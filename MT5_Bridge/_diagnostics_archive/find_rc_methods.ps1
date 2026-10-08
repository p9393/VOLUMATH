$core = [System.Reflection.Assembly]::LoadFrom('C:\Program Files (x86)\NinjaTrader 8\bin64\NinjaTrader.Core.dll')
$rithmic = [System.Reflection.Assembly]::LoadFrom('C:\Program Files (x86)\NinjaTrader 8\bin64\NinjaTrader.Rithmic.dll')
$rcType = $core.GetType('NinjaTrader.Cbi.RithmicConnection')

Write-Output "=== Methods using RithmicConnection ==="
foreach ($asm in @($core, $rithmic)) {
    foreach ($t in $asm.GetTypes()) {
        foreach ($m in $t.GetMethods([System.Reflection.BindingFlags]'Public,NonPublic,Instance,Static')) {
            $hasParam = $false
            foreach ($p in $m.GetParameters()) {
                if ($p.ParameterType -eq $rcType) { $hasParam = $true }
            }
            if ($hasParam -or $m.ReturnType -eq $rcType) {
                Write-Output "$($asm.GetName().Name): $($t.FullName).$($m.Name)"
            }
        }
    }
}
