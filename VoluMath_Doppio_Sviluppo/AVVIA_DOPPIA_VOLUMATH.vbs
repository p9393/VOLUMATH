Option Explicit
Dim sh, fs, base, item, port, serverPath, env, attempt, ok, failures
Set sh = CreateObject("WScript.Shell")
Set fs = CreateObject("Scripting.FileSystemObject")
Set env = sh.Environment("PROCESS")
base = fs.GetParentFolderName(WScript.ScriptFullName)
failures = ""

For Each item In Array(Array("USTEC", "18890"), Array("XAUUSD", "18891"), Array("SP500", "18892"), Array("EURUSD", "18893"))
  port = item(1)
  If Not IsReady(port) Then
    serverPath = base & "\" & item(0) & "\MT5_Bridge\server.js"
    env("VOLUMATH_PORT") = port
    sh.CurrentDirectory = fs.GetParentFolderName(serverPath)
    On Error Resume Next
    sh.Run "node """ & serverPath & """", 0, False
    If Err.Number <> 0 Then failures = failures & item(0) & ": " & Err.Description & vbCrLf
    Err.Clear
    On Error GoTo 0
  End If
Next

For Each item In Array(Array("USTEC", "18890"), Array("XAUUSD", "18891"), Array("SP500", "18892"), Array("EURUSD", "18893"))
  ok = False
  For attempt = 1 To 30
    If IsReady(item(1)) Then
      ok = True
      Exit For
    End If
    WScript.Sleep 500
  Next
  If Not ok Then failures = failures & item(0) & ": server non raggiungibile sulla porta " & item(1) & vbCrLf
Next

If failures <> "" Then MsgBox "Avvio Volumath incompleto:" & vbCrLf & failures, 48, "Volumath2"
If IsReady("18890") Then sh.Run "http://127.0.0.1:18890/"

Function IsReady(checkPort)
  Dim req
  IsReady = False
  On Error Resume Next
  Set req = CreateObject("MSXML2.ServerXMLHTTP.6.0")
  req.setTimeouts 1000, 1000, 1000, 1000
  req.open "GET", "http://127.0.0.1:" & checkPort & "/api/health", False
  req.send
  If Err.Number = 0 Then IsReady = (req.status = 200)
  Err.Clear
  On Error GoTo 0
End Function
