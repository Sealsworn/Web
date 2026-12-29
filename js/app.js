(() => {
    const cfg = window.TOWER_CONFIG || {};
    const repo = cfg.GITHUB_REPO || "";
    const $ = id => document.getElementById(id);

    // Configurar marked (Markdown → HTML)
    if (typeof marked !== "undefined") {
        marked.setOptions({
            breaks: true,
            gfm: true
        });
    }

    const i18n = () => window.SEALSWORN_I18N;
    const lang = () => i18n()?.language || "es";
    const t = (es, en) => lang() === "en" ? en : es;

    // GitHub Releases bilingual format:
    // <!-- lang:es -->Spanish Markdown<!-- lang:en -->English Markdown
    // The original Spanish-only release body remains available as a fallback.
    function releaseNotes(body) {
        const source = (body || "").trim();
        if (!source) return {text:"",fallback:false};
        const parts = [...source.matchAll(/<!--\s*lang:(es|en)\s*-->/gi)];
        if (!parts.length) return {text:source,fallback:lang()==="en"};
        const sections = {};
        parts.forEach((part,index) => {
            const from = part.index + part[0].length;
            const to = index+1 < parts.length ? parts[index+1].index : source.length;
            sections[part[1].toLowerCase()] = source.slice(from,to).trim();
        });
        // La raya "---" que separa un idioma del siguiente sobra al final del bloque.
        const trim = s => s.replace(/(?:\s*\n\s*(?:-{3,}|\*{3,}|_{3,})\s*)+$/, "").trim();
        const selected = sections[lang()];
        if (selected) return {text:trim(selected),fallback:false};
        return {text:trim(sections.es || sections.en || source),fallback:true};
    }

    // Marcadores de plataforma de RELEASE_GUIDELINES §13: <!-- plataforma: X -->.
    // "todas" (o sin marcador, como las releases antiguas) es contenido general.
    const PLATFORMS = {
        pc: { label: () => t("🖥️ Solo Windows", "🖥️ Windows only"), word: /windows/i },
        android: { label: () => t("📱 Solo Android", "📱 Android only"), word: /android/i },
        linux: { label: () => t("🐧 Solo Linux", "🐧 Linux only"), word: /linux/i }
    };

    // Parte las notas en tramos por marcador de plataforma, en el orden original.
    function platformChunks(text) {
        const parts = text.split(/<!--\s*plataforma\s*:\s*([a-z]+)\s*-->/i);
        const chunks = [{ platform: "todas", text: parts[0] }];
        for (let i = 1; i < parts.length; i += 2)
            chunks.push({ platform: parts[i].toLowerCase(), text: parts[i + 1] });
        return chunks.filter(c => c.text.replace(/<!--[\s\S]*?-->/g, "").trim());
    }

    function markdownHtml(text) {
        // Los comentarios HTML (marcadores) no se enseñan nunca (§15.3).
        text = text.replace(/<!--[\s\S]*?-->/g, "");
        if (typeof marked === "undefined" || typeof DOMPurify === "undefined")
            return "<pre style='white-space:pre-wrap'>" + esc(text) + "</pre>";
        return DOMPurify.sanitize(marked.parse(text), { USE_PROFILES: { html: true } });
    }

    function renderMarkdown(body) {
        const notes = releaseNotes(body);
        const message = t("Esta versión no incluye notas de publicación.", "This release has no notes.");
        if (!notes.text) return "<p>" + message + "</p>";

        // Lo que es de una sola plataforma va con borde y etiqueta, para no
        // confundirlo con lo general (§15.3). Si el tramo ya empieza con un título
        // que nombra la plataforma ("## 📱 Android"), basta con el borde.
        const content = platformChunks(notes.text).map(c => {
            const html = markdownHtml(c.text);
            const p = PLATFORMS[c.platform];
            if (!p) return html;
            const first = c.text.replace(/<!--[\s\S]*?-->/g, "").trim().split("\n")[0];
            const named = /^#/.test(first) && p.word.test(first);
            const tag = named ? "" : `<span class="platform-tag">${p.label()}</span>`;
            return `<div class="platform-block">${tag}${html}</div>`;
        }).join("");

        if (notes.fallback && lang() === "en")
            return '<p class="notes-language-notice" data-no-translate>Release notes are currently available in Spanish only.</p>' + content;
        return content;
    }

    // Detectar la fase de desarrollo de la Release.
    // Solo mira lo anterior a " | " (§5.2): el nombre de la actualización
    // podría contener palabras como "Beta".
    function phase(t) {
        t = (t || "").split("|")[0].toLowerCase();

        if (t.includes("pre-alpha") || t.includes("prealpha"))
            return "PRE-ALPHA";

        if (t.includes("alpha"))
            return "ALPHA";

        if (t.includes("beta"))
            return "BETA";

        if (t.includes("stable") || t.includes("estable"))
            return "ESTABLE";

        return "VERSIÓN";
    }

    // Preferir el tag real: conserva sufijos como 0.20.4e.
    function version(r) {
        const tag = (r.tag_name || "").trim();
        if (tag) return /^v/i.test(tag) ? tag : "v" + tag;
        const match = (r.name || "").match(/v?\d+\.\d+(?:\.\d+)*(?:[a-z]+)?/i);
        return match ? (match[0].startsWith("v") ? match[0] : "v" + match[0]) : "—";
    }

    // Ordenar números y sufijos: 0.20.4e > 0.20.4d > 0.20.4.
    function compareVersions(a, b) {
        const parse = r => {
            const match = version(r).match(/v?(\d+(?:\.\d+)*)([a-z]*)/i);
            return match ? { parts: match[1].split(".").map(Number), suffix: match[2].toLowerCase() }
                         : { parts: [], suffix: "" };
        };
        const va = parse(a), vb = parse(b);
        for (let i = 0; i < Math.max(va.parts.length, vb.parts.length); i++) {
            const delta = (vb.parts[i] || 0) - (va.parts[i] || 0);
            if (delta) return delta;
        }
        const suffixOrder = vb.suffix.localeCompare(va.suffix, "en");
        if (suffixOrder) return suffixOrder;
        return new Date(b.published_at || b.created_at) -
               new Date(a.published_at || a.created_at);
    }

    // Mostrar únicamente el nombre descriptivo, sin fase ni versión duplicada.
    // - "SEALSWORN — Alpha 0.23.0 | Sworn in Your Hands" → "Sworn in Your Hands" (§5.2)
    // - "SEALSWORN — Alpha 0.23.1" (sin nombre)          → texto por defecto (§5.1)
    // - "Alpha 0.21.7b Tower" (títulos antiguos)          → texto por defecto
    function title(r) {
        let name = (r.name || "").trim();
        const bar = name.indexOf("|");
        if (bar >= 0) name = name.slice(bar + 1).trim();
        else name = name.replace(/^sealsworn\s*[—–-]?\s*/i, "");
        name = name.replace(/^(?:pre[- ]?alpha|alpha|beta|stable|estable|release|versi[oó]n)\b\s*[:—–-]?\s*/i, "");
        const tag = (r.tag_name || "").replace(/^v/i, "");
        if (tag) name = name.replace(new RegExp("^v?" + tag.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "(?=\\s|$|[-—–:])", "i"), "").trim();
        name = name.replace(/^v?\d+\.\d+(?:\.\d+)*(?:[a-z]+)?\s*[:—–-]?\s*/i, "");
        name = name.replace(/^[:—–-]\s*/, "").trim();
        // En los títulos antiguos solo quedaba el nombre interno ("Tower").
        name = name.replace(/^tower$/i, "");
        return name || t("Novedades de SEALSWORN", "SEALSWORN update");
    }

    // Formatear fecha.
    function date(d) {
        return d
            ? new Intl.DateTimeFormat(lang() === "en" ? "en-GB" : "es-ES").format(new Date(d))
            : "";
    }

    // Escapar caracteres HTML.
    function esc(s) {
        return String(s).replace(/[&<>"']/g, c => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        }[c]));
    }

    // Metadatos públicos de los archivos adjuntos a cada GitHub Release.
    function fileSize(bytes) {
        if (!Number.isFinite(bytes) || bytes < 0) return "";
        return bytes >= 1048576
            ? (bytes / 1048576).toLocaleString(lang() === "en" ? "en-GB" : "es-ES", { maximumFractionDigits: 1 }) + " MB"
            : (bytes / 1024).toLocaleString(lang() === "en" ? "en-GB" : "es-ES", { maximumFractionDigits: 0 }) + " KB";
    }

    // Etiqueta de cada archivo por su nombre (§9). Vale para los nombres nuevos
    // (SEALSWORN-0.23.0-Android.apk) y los antiguos (Tower-0.18.1i.zip,
    // Sealsworn_Setup_0.22.0.exe). Lo que no reconoce se enseña con su nombre.
    function assetLabel(a) {
        const n = a.name || "";
        const arch = (n.match(/-(arm64|armv7)\b/i) || [])[1];
        if (/\.apk$/i.test(n)) return "Android (.apk)" + (arch ? " " + arch : "");
        if (/\.exe$/i.test(n)) return t("Instalador (.exe)", "Installer (.exe)");
        if (/\.zip$/i.test(n) && /linux/i.test(n)) return "Linux (.zip)";
        if (/\.zip$/i.test(n) && /macos/i.test(n)) return "macOS (.zip)";
        if (/\.zip$/i.test(n)) return t("Versión portable (.zip)", "Portable version (.zip)");
        return n;
    }

    function downloadLabel(count) {
        return count.toLocaleString(lang() === "en" ? "en-GB" : "es-ES") + (count === 1 ? t(" descarga"," download") : t(" descargas"," downloads"));
    }

    // Mostrar la última Release.
    function setLatest(r) {
        $("release-status").hidden = true;
        const label = phase(r.name) + " " + version(r);
        $("version-link").textContent = label;
        $("latest-phase").textContent = label;
        $("latest-title").textContent = title(r);
        $("latest-date").textContent = t("Publicado el ", "Published on ") + date(r.published_at || r.created_at);
        $("build-label").textContent = label + " · " + title(r);
        document.querySelector(".current-release").hidden = false;

        const platform = file => {
            if (/\.apk$/i.test(file.name)) return "android";
            if (/\.(exe|zip)$/i.test(file.name) && !/linux|macos/i.test(file.name)) return "windows";
            return "";
        };
        const rank = file => platform(file) === "windows" ? (/\.exe$/i.test(file.name) ? 0 : 1)
            : platform(file) === "android" ? 2 : 3;
        const files = [...(r.assets || [])].sort((a,b) => rank(a) - rank(b));
        for (const id of ["windows", "android"]) {
            $(id).hidden = !files.some(file => platform(file) === id);
        }
        $("files").replaceChildren();
        for (const file of files) {
            const link = document.createElement("a");
            link.href = file.browser_download_url;
            link.target = "_blank";
            link.rel = "noopener";
            link.title = file.name;
            const os = platform(file);
            if (os) link.append($(os).querySelector("svg").cloneNode(true));
            const name = document.createElement("span");
            name.textContent = (os === "windows" ? "Windows · " : "") + assetLabel(file);
            const meta = document.createElement("small");
            meta.textContent = fileSize(file.size) + " · " + downloadLabel(file.download_count || 0);
            name.append(meta);
            link.append(name, document.querySelector(".red svg").cloneNode(true));
            $("files").append(link);
        }

        const notesWrap = $("latest-notes");
        const notesBody = $("notes-body");

        if (r.body && r.body.trim()) {
            notesWrap.hidden = false;
            notesBody.innerHTML = renderMarkdown(r.body);
        } else {
            notesWrap.hidden = true;
            notesWrap.open = false;
            notesBody.innerHTML = "";
        }
    }

    // Mostrar las versiones anteriores.
    function list(rs) {
        let root = $("release-list");
        let older = rs.slice(1);
        let showAll = $("show-all-releases");
        let expanded = showAll.getAttribute("aria-expanded") === "true";
        const renderRows = () => {
            const openRows = new Set([...root.querySelectorAll(".open")].map(row => row.dataset.version));
            root.replaceChildren();
            const visible = expanded ? older : older.slice(0, 5);
            visible.forEach(r => appendReleaseRow(root, r, openRows.has(version(r))));
            showAll.hidden = older.length <= 5;
            showAll.textContent = expanded ? t("Ver menos versiones","Show fewer versions") : t("Ver todas las versiones","View all versions");
            showAll.setAttribute("aria-expanded", String(expanded));
        };
        showAll.onclick = () => { expanded = !expanded; renderRows(); };
        renderRows();
    }

    function appendReleaseRow(root, r, isOpen) {
            let row = document.createElement("article");
            row.className = "release-row";
            row.dataset.version = version(r);
            row.classList.toggle("open", isOpen);

            let b = document.createElement("button");

            b.className = "release-summary";
            b.type = "button";
            b.setAttribute("aria-expanded", String(isOpen));

            b.innerHTML = `
                <span class="phase-pill">${phase(r.name)}</span>
                <span class="release-number">${version(r)}</span>
                <span class="release-description">
                    ${esc(title(r) || "Versión de SEALSWORN")}
                </span>
                <span class="release-date">
                    ${t("Publicado el ","Published on ")}${date(r.published_at || r.created_at)}
                </span>
                <span class="chevron" aria-hidden="true">+</span>
            `;

            let d = document.createElement("div");
            d.className = "release-details";

            let md = document.createElement("div");
            md.className = "markdown-body";
            md.innerHTML = renderMarkdown(r.body);
            d.append(md);

            let assets = document.createElement("div");
            assets.className = "asset-links";

            (r.assets || []).forEach(a => {
                let x = document.createElement("a");

                x.href = a.browser_download_url;
                x.target = "_blank";
                x.rel = "noopener";
                x.textContent = "↓ " + assetLabel(a);
                x.title = a.name;

                const meta = document.createElement("span");
                meta.className = "asset-meta";
                meta.textContent = [fileSize(a.size), downloadLabel(a.download_count || 0)]
                    .filter(Boolean).join(" · ");

                const item = document.createElement("div");
                item.className = "asset-item";
                item.append(x, meta);
                assets.append(item);
            });

            if (!r.assets || !r.assets.length) {
                let x = document.createElement("a");

                x.href = r.html_url;
                x.target = "_blank";
                x.rel = "noopener";
                x.textContent = t("Ver publicación en GitHub","View release on GitHub");

                assets.append(x);
            }

            d.append(assets);

            b.addEventListener("click", () => {
                let open = row.classList.toggle("open");
                b.setAttribute("aria-expanded", String(open));
            });

            row.append(b, d);
            root.append(row);
    }

    let currentReleases = null;
    document.addEventListener("sealsworn:language", () => {
        if (!currentReleases?.length) return;
        setLatest(currentReleases[0]);
        list(currentReleases);
    });

    // Cargar Releases desde GitHub.
    async function init() {
        try {
            const res = await fetch(
                "https://api.github.com/repos/" + repo + "/releases?per_page=100",
                { signal: AbortSignal.timeout(10000) }
            );

            if (!res.ok) {
                throw Error(res.status);
            }

            let rs = await res.json();

            // Filtrar versiones preliminares si están desactivadas.
            if (!cfg.SHOW_PRERELEASES) {
                rs = rs.filter(r => !r.prerelease);
            }

            // Eliminar borradores.
            rs = rs.filter(r => !r.draft);

            // ORDENAR NUMÉRICAMENTE DE MAYOR A MENOR.
            rs.sort(compareVersions);

            if (!rs.length) {
                $("release-status").textContent = "Aún no hay versiones públicas.";
                return;
            }

            currentReleases = rs;
            // La primera versión será siempre la más reciente numéricamente.
            setLatest(rs[0]);

            // El resto aparecerá en el historial.
            list(rs);

        } catch (error) {
            // Si GitHub no responde, siguen disponibles los enlaces directos a Releases.
            $("release-status").textContent = "No hemos podido consultar la última versión. Puedes ver los archivos en GitHub.";
            console.warn("GitHub Releases", error);
        }
    }

    // Galería automática: cualquier pareja nombre.webp + nombre_640.webp
    // subida a la carpeta de la versión aparece sin modificar la web.
    function initGallery() {
        const gallery = document.getElementById("capturas");
        const grid = document.getElementById("gallery-grid");
        const toggle = document.getElementById("gallery-toggle");
        const viewer = document.getElementById("shot-viewer");
        const viewerImg = document.getElementById("shot-viewer-img");
        const viewerTitle = document.getElementById("shot-viewer-title");
        const viewerCount = document.getElementById("shot-viewer-count");
        if (!gallery || !grid || !viewer || !viewerImg) return;

        const titles = {
            "01_banda": "Tu banda, lista para el combate.",
            "02_rey_esqueleto": "Todos contra el Rey Esqueleto.",
            "03_batalla_interfaz": "Pelea junto a tus aliados.",
            "04_gran_nigromante": "Esquiva las almas del Gran Nigromante.",
            "05_rey_invoca": "El Rey llama a su escolta.",
            "06_abominacion": "La Abominación rompe el suelo.",
            "07_sanador": "El Sanador te mantiene en pie.",
            "08_arco": "Una lluvia de flechas.",
            "09_mercado_cautivos": "Algunos juramentos se compran.",
            "10_magia_biblioteca": "Magia en la biblioteca prohibida.",
            "11_menu_aliados": "Tres grupos. Un líder.",
            "12_brujo_de_fuego": "Las llamas del Brujo de Fuego."
        };
        const root = "assets/images/capturas/0.25/";
        const api = "https://api.github.com/repos/Sealsworn/Web/contents/" + root + "?ref=main";
        let shots = [];
        let expanded = false;
        let current = 0;
        let touchStart = null;
        const titleFromName = name => name
            .replace(/^\d+[_-]*/, "")
            .replace(/[_-]+/g, " ")
            .replace(/\s+/g, " ")
            .trim()
            .replace(/^./, c => c.toUpperCase());
        const preload = index => {
            if (!shots.length) return;
            const img = new Image();
            img.src = shots[(index + shots.length) % shots.length].full;
        };
        const show = index => {
            if (!shots.length) return;
            current = (index + shots.length) % shots.length;
            const shot = shots[current];
            viewerImg.src = shot.full;
            viewerImg.alt = i18n().t(shot.alt);
            viewerTitle.textContent = i18n().t(shot.title);
            viewerCount.textContent = (current + 1) + " / " + shots.length;
            preload(current - 1);
            preload(current + 1);
        };
        const render = () => {
            grid.replaceChildren();
            const visible = expanded ? shots : shots.slice(0, 4);
            visible.forEach(shot => {
                const button = document.createElement("button");
                button.type = "button";
                button.className = "shot";
                const img = document.createElement("img");
                img.src = shot.thumb;
                img.alt = "";
                img.width = 640;
                img.height = 360;
                img.loading = "lazy";
                img.onerror = () => { button.hidden = true; };
                const caption = document.createElement("span");
                caption.className = "shot-caption";
                caption.textContent = shot.title;
                button.append(img, caption);
                button.addEventListener("click", () => {
                    show(shots.indexOf(shot));
                    viewer.showModal();
                });
                grid.append(button);
            });
            toggle.hidden = shots.length <= 4;
            toggle.textContent = expanded ? t("Ver menos capturas", "Show fewer screenshots") : t("Ver todas las capturas", "View all screenshots") + " (" + shots.length + ")";
            toggle.setAttribute("aria-expanded", String(expanded));
            gallery.hidden = !shots.length;
        };
        document.addEventListener("sealsworn:language", () => {
            if (shots.length) render();
        });
        toggle.addEventListener("click", () => {
            expanded = !expanded;
            render();
            if (!expanded) gallery.scrollIntoView({ block:"start" });
        });
        viewer.querySelector(".shot-viewer-prev").addEventListener("click", () => show(current - 1));
        viewer.querySelector(".shot-viewer-next").addEventListener("click", () => show(current + 1));
        viewer.querySelector(".shot-viewer-close").addEventListener("click", () => viewer.close());
        viewer.addEventListener("click", event => { if (event.target === viewer) viewer.close(); });
        viewer.addEventListener("keydown", event => {
            if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
                event.preventDefault();
                show(current + (event.key === "ArrowRight" ? 1 : -1));
            }
        });
        viewer.addEventListener("touchstart", event => {
            if (event.touches.length === 1) touchStart = { x:event.touches[0].clientX, y:event.touches[0].clientY };
        }, { passive:true });
        viewer.addEventListener("touchend", event => {
            if (!touchStart || !event.changedTouches.length) return;
            const dx = event.changedTouches[0].clientX - touchStart.x;
            const dy = event.changedTouches[0].clientY - touchStart.y;
            touchStart = null;
            if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.25) show(current + (dx < 0 ? 1 : -1));
        }, { passive:true });

        const fromName = name => {
            const title = Object.hasOwn(titles, name) ? titles[name] : titleFromName(name);
            return {full:root + name + ".webp", thumb:root + name + "_640.webp", title, alt:title};
        };
        shots = Object.keys(titles).map(fromName);
        render();
        fetch(api, { headers:{ Accept:"application/vnd.github+json" } })
            .then(res => { if (!res.ok) throw Error(res.status); return res.json(); })
            .then(files => {
                const names = new Set(files.filter(f => f.type === "file").map(f => f.name));
                const entries = [...names].filter(n => /_640\.webp$/i.test(n) && names.has(n.replace(/_640\.webp$/i, ".webp")));
                entries.sort((a,b) => a.localeCompare(b, "es", {numeric:true}));
                if (entries.length && !viewer.open) {
                    shots = entries.map(n => fromName(n.replace(/_640\.webp$/i, "")));
                    render();
                }
            })
            .catch(error => console.warn("Galería local", error));
    }

    function initNavigation() {
        const links = [...$("navigation").querySelectorAll("a")];
        const menu = $("menu");
        const toggle = open => {
            menu.setAttribute("aria-expanded", String(open));
            $("navigation").classList.toggle("open", open);
        };
        document.addEventListener("click", event => {
            toggle(menu.contains(event.target) && menu.getAttribute("aria-expanded") !== "true");
        });
        document.addEventListener("keydown", event => {
            if (event.key === "Escape" && menu.getAttribute("aria-expanded") === "true") {
                toggle(false);
                menu.focus();
            }
        });
        const update = () => {
            const current = links.filter(a => document.querySelector(a.hash).getBoundingClientRect().top < innerHeight * .35).pop() || links[0];
            const active = innerHeight + scrollY >= document.documentElement.scrollHeight - 2 ? links.at(-1) : current;
            if (active.hasAttribute("aria-current")) return;
            links.forEach(a => a.removeAttribute("aria-current"));
            active.setAttribute("aria-current", "location");
        };
        window.addEventListener("scroll", update, {passive:true});
        update();

        function openDialog(dialog) {
            dialog.showModal();
            dialog.querySelector("video")?.play().catch(() => {});
        }
        for (const link of document.querySelectorAll('[aria-haspopup="dialog"]')) {
            link.addEventListener("click", event => {
                event.preventDefault();
                openDialog(document.querySelector(link.hash));
            });
        }
        for (const dialog of [$("trailer"), $("descargas")]) {
            dialog.querySelector(".close").addEventListener("click", () => dialog.close());
            dialog.addEventListener("click", event => {
                if (event.target !== dialog) return;
                const box = dialog.getBoundingClientRect();
                if (event.clientX < box.left || event.clientX > box.right ||
                    event.clientY < box.top || event.clientY > box.bottom) dialog.close();
            });
            dialog.addEventListener("close", () => {
                dialog.querySelector("video")?.pause();
                if (location.hash === "#" + dialog.id) history.replaceState(null, "", location.href.split("#")[0]);
            });
        }
        function deepLink() {
            const target = $(location.hash.slice(1));
            if (target?.matches("#trailer,#descargas") && !target.open) openDialog(target);
            if (target?.matches("details")) {
                target.open = true;
                target.scrollIntoView();
            }
        }
        window.addEventListener("hashchange", deepLink);
        deepLink();
    }

    // Si los scripts del CDN terminan después de la API, dar formato a las notas.
    window.addEventListener("load", () => {
        if (currentReleases && typeof marked !== "undefined" && typeof DOMPurify !== "undefined" &&
            document.querySelector(".markdown-body > pre[style]")) {
            setLatest(currentReleases[0]);
            list(currentReleases);
        }
    });
    function initCodex() {
        const list = document.querySelector(".codex-tabs");
        const tabs = [...list.querySelectorAll("button")];
        const pages = tabs.map(tab => $(tab.getAttribute("aria-controls")));

        function select(index) {
            tabs.forEach((tab, i) => {
                tab.setAttribute("aria-selected", String(i === index));
                tab.tabIndex = i === index ? 0 : -1;
                pages[i].hidden = i !== index;
            });
        }

        tabs.forEach((tab, i) => {
            const page = pages[i];
            page.setAttribute("role", "tabpanel");
            page.setAttribute("aria-labelledby", tab.id);
            page.tabIndex = 0;
            tab.addEventListener("click", () => select(i));
            tab.addEventListener("keydown", event => {
                const keys = {
                    ArrowLeft: (i + tabs.length - 1) % tabs.length,
                    ArrowRight: (i + 1) % tabs.length,
                    Home: 0,
                    End: tabs.length - 1
                };
                if (!Object.hasOwn(keys, event.key)) return;
                event.preventDefault();
                const index = keys[event.key];
                select(index);
                tabs[index].focus();
            });
        });
        select(0);
        list.hidden = false;
    }

    initCodex();
    initNavigation();
    initGallery();
    init();
})();
