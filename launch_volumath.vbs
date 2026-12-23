Set WshShell = CreateObject("WScript.Shell")
Set fso = CreateObject("Scripting.FileSystemObject")

volumathBridgeDir = "C:\Users\RCG\Desktop\trading istituzionale\TPO originali MT5\VoluMath_Web\MT5_Bridge"

' 1. Verifica se il Gateway VoluMath su porta 8888 e gia attivo
isListening = False
On Error Resume Next
Set http = CreateObject("MSXML2.ServerXMLHTTP.6.0")
http.open "GET", "http://127.0.0.1:8888/api/feed/status", False
http.setTimeouts 1500, 1500, 1500, 1500
http.send

If Err.Number = 0 And http.status = 200 Then
    isListening = True
End If
On Error GoTo 0

' 2. Se non e attivo, avvialo in background 100% invisibile (finestra nascosta = 0)
If Not isListening Then
    WshShell.CurrentDirectory = volumathBridgeDir
    WshShell.Run "node server.js", 0, False
    WScript.Sleep 2000
End If

' 3. Apre l'interfaccia 3D nel browser predefinito
WshShell.Run "http://localhost:8888/index.html"
