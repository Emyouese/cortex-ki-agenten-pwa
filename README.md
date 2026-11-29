# CORTEX (KI-Agenten) – V0.4.0

Bestätigter Zwischenstand 29.11.2026: CORTEX-TEST-001, 3 lokale Android-Benachrichtigungen (Office, Finance, Security), 3 Berichte im lokalen Archiv, gleicher Testbezug. Nachweis durch Nutzerscreenshots. Kein Nachweis für Server-Push oder automatischen Agentenbericht.

V0.4: getrennte öffentliche PWA-Hülle und privater Serverkanal. Einmalige Geräte-Kopplung, Push-Abonnement, serverseitig persistente Statusberichte, Remote-Test und getrennte Zustell-/Öffnungszustände. Keine privaten Rohdaten in öffentlichen Dateien. Keine Zugangsdaten im Repository. Lokale Testdaten bleiben unverändert; echte Agentenberichte bleiben in ChatGPT, der Serverkanal erhält zunächst nur typisierte nicht identifizierende Statusmeldungen. E2E-Gerätetest und reguläre Agentenläufe müssen separat abgenommen werden. Crypto Cortex bleibt unberührt.
