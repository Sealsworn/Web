# SEALSWORN 0.25 — revisión de cumplimiento (interna, no publicar)
27/12/2026. Revisión documental preliminar, no certificación jurídica. No se exige consulta profesional preventiva como puerta de lanzamiento; escalar dudas materiales no resueltas.

## Decisiones y fundamento
1. Responsable: persona física que opera como Farga Studios; identificar nombre y contacto en privacidad (RGPD 13). LSSI art. 10: determinar si existe actividad económica directa o indirecta; gratuidad no basta para excluirla. Si aplica, completar domicilio, NIF y demás información exigible antes de publicar; no inventar ni publicar domicilio privado sin autorización.
2. Telemetría y errores automáticos: consentimiento específico (RGPD 6.1.a, 7), apagado por defecto, retirada sencilla, acreditar versión del aviso y elección. Reportes voluntarios: consentimiento informado independiente al enviar; captura opcional preferiblemente desmarcada, advertir sobre texto y datos incidentales. Actualizaciones y seguridad: interés legítimo sujeto a documentar necesidad, alternativas y ponderación; explicar IP y opción de desactivar actualizaciones. Discord: activación informada separada, cliente local PC; datos de cuenta devueltos no usados, guardados ni reenviados según informe 30.22f. Correspondencia: gestionar solicitudes según finalidad, obligación legal para derechos.
3. Menores: LOPDGDD art. 7 establece umbral español de 14 años; RGPD art. 8 permite umbrales nacionales 13–16. Mantener política conservadora de 16 para consentimiento propio, sin afirmar que sea el umbral español. Aplicar también a reportes y Discord, contemplar requisitos locales y del proveedor; valorar mecanismos proporcionados de comprobación, sin recoger fecha de nacimiento innecesariamente.
4. Cloudflare: DPA v6.4 (3 abril 2026) contempla acuerdos self-serve; verificar aceptación y cobertura de servicios concretos, subencargados, transferencias y garantías del capítulo V. D1 UE no implica procesamiento exclusivamente europeo. Si no se acredita, usar escenario B sin envíos.
5. Retención aprobada: máximo 12 meses para telemetría y errores automáticos, 6 meses para reportes y capturas, también para 0.24 en Google. Limpieza manual trimestral anticipando vencimientos hasta la siguiente revisión. Peticiones de borrado atendidas en un mes como máximo. D1 permite recuperación durante aproximadamente siete días adicionales; verificar copias, notas de triage y eliminación en Google. No prometer borrado automático. Derechos por correo, identificación proporcionada mediante ID de instalación o reporte; atender peticiones de borrado en un mes como máximo. No exigir DNI por defecto. No conservar datos identificables innecesarios. No migrar datos históricos sin base válida.
6. Web: revisar cookies y almacenamiento local efectivos, incluidos terceros. Solo consentimiento previo para tecnologías no exentas conforme LSSI 22.2 cuando aplique; no instalar banner innecesario. Condiciones: preservar derechos imperativos, no excluir responsabilidad indiscriminadamente. Revisar normativa de consumo si se ofrece contenido digital a cambio de datos personales, aunque sea gratuito.
7. Mantener registro sencillo y análisis de riesgos (RGPD 30, 32, 35). No se aprecia obligación evidente de DPD por la información disponible (37), ni se concluye ausencia de EIPD sin evaluar seguimiento, menores, volumen y combinación de datos. Documentar evaluación antes de activar telemetría. Brechas: contener, documentar, evaluar riesgo, notificar AEPD en 72 horas cuando proceda y afectados si alto riesgo (33–34).

## Registro inicial de actividades
Responsable y contacto: los aprobados en política; confirmar dirección de contacto. Interesados: jugadores y visitantes. Sin cuentas ni pagos según inventario.
| Actividad | Datos | Finalidad/base propuesta | Destinatarios | Retención |
|---|---|---|---|---|
| Telemetría A | IDs instalación/sesión/partida, juego, dispositivo, rendimiento, errores | Mejora y diagnóstico / consentimiento | Cloudflare | 12 meses máximo, copias D1 aprox. 7 días adicionales |
| Reportes A | Texto, ID reporte, contexto, dispositivo, captura opcional; IDs adicionales si telemetría activa | Diagnóstico / consentimiento independiente | Cloudflare | 6 meses máximo, copias D1 aprox. 7 días adicionales |
| Actualizaciones A/B | IP y metadatos de conexión | Consulta versión / interés legítimo a ponderar | GitHub | Según proveedor |
| Discord A/B | Actividad, zona, mazmorra, tiempo, PID, botón | Presencia / consentimiento | Cliente Discord y servicio Discord | Según proveedor |
| Web A/B | IP y metadatos técnicos | Entrega y seguridad / interés legítimo a ponderar | Cloudflare Pages | Confirmar registros |
| Contacto A/B | Correo, contenido, ID si necesario | Soporte o derechos / finalidad correspondiente | Proveedor de correo | Mientras necesario; fijar revisión |
Medidas: HTTPS, acceso restringido y MFA, minimización, límites de recepción, eliminación y pruebas de restauración. Confirmar implantación; no presentar medidas propuestas como existentes.

Datos 0.24 en Google: mismos límites de 12/6 meses y limpieza manual trimestral; verificar eliminación de hojas, JSON, capturas y papelera. No confundir con el receptor de 0.25.

## Riesgos y controles mínimos
- Identificación incidental por captura/ruta/texto: aviso, minimización, acceso limitado, borrado.
- Correlación por ID persistente: no divulgar, limitar acceso y plazo.
- Menores: opciones apagadas, aviso claro y comprobación proporcionada.
- Acceso indebido/abuso del receptor: autenticación administrativa, límites, interruptor, logs sin payload.
- Transferencias: verificar DPA, garantías y ubicación; no afirmar exclusividad UE.
- Derechos: comprobar eliminación de todos los registros relacionados y copias según ciclo.
- Revisar evaluación al crecer, monetizar, incorporar cuentas o ampliar datos.

## Puerta de lanzamiento
PM/Code confirma escenario A o B, inventario final, ausencia de envíos a Google, consentimiento/retirada, derechos, borrado y seguridad; verificar configuración web y contratos, cerrar dudas LSSI y menores. Copiar solo pareja de documentos elegida a raíz, revisar ES/EN, CSS y enlaces; aprobación Manu antes de fusionar. Mantener URLs públicas actuales. No publicar este documento interno ni variantes no elegidas.

## Fuentes
- RGPD: https://eur-lex.europa.eu/eli/reg/2016/679/oj
- LOPDGDD: https://www.boe.es/eli/es/lo/2018/12/05/3
- LSSI: https://www.boe.es/buscar/act.php?id=BOE-A-2002-13758
- AEPD: https://www.aepd.es/guias-y-herramientas/herramientas/facilita-rgpd
- Cloudflare DPA: https://www.cloudflare.com/cloudflare-customer-dpa/
- Cloudflare SCC: https://www.cloudflare.com/cloudflare-customer-scc/
