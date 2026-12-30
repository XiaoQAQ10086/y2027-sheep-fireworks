Set WshShell = CreateObject("WScript.Shell")
Set fso = CreateObject("Scripting.FileSystemObject")
scriptDir = fso.GetParentFolderName(WScript.ScriptFullName)
WshShell.CurrentDirectory = scriptDir

' Check if Node.js is installed; if not, seamlessly use built-in Windows PowerShell server (zero dependencies!)
hasNode = (WshShell.Run("cmd /c where node >nul 2>nul", 0, True) = 0)
If hasNode Then
  WshShell.Run "cmd /c node """ & scriptDir & "\server.mjs""", 0, False
Else
  WshShell.Run "powershell -WindowStyle Hidden -NoProfile -ExecutionPolicy Bypass -File """ & scriptDir & "\server.ps1"" -Port 4173", 0, False
End If

WScript.Sleep 1600
WshShell.Run "explorer.exe http://localhost:4173", 1, False
