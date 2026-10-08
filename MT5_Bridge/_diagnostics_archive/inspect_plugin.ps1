$asm = [System.Reflection.Assembly]::LoadFrom('C:\Program Files (x86)\Rithmic\Rithmic Trader Pro\RithmicPlugin.dll')
foreach ($t in $asm.GetExportedTypes()) {
    Write-Output "TYPE: $($t.FullName)"
    foreach ($m in $t.GetMethods([System.Reflection.BindingFlags]'Public,NonPublic,Instance,Static,DeclaredOnly')) {
        Write-Output "   METHOD: $($m.ToString())"
    }
    foreach ($f in $t.GetFields([System.Reflection.BindingFlags]'Public,NonPublic,Instance,Static,DeclaredOnly')) {
        Write-Output "   FIELD: $($f.ToString())"
    }
}
