$asm = [System.Reflection.Assembly]::LoadFrom('C:\Program Files (x86)\NinjaTrader 8\bin64\NinjaTrader.Rithmic.dll')
$type = $asm.GetType('NinjaTrader.Rithmic.Adapter')
foreach ($f in $type.GetFields([System.Reflection.BindingFlags]'Public,NonPublic,Instance,Static,DeclaredOnly')) {
    Write-Output "$($f.Name) : $($f.FieldType.FullName) (from $($f.FieldType.Assembly.GetName().Name))"
}
