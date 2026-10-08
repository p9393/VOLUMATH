$asm = [System.Reflection.Assembly]::LoadFrom('C:\Program Files (x86)\NinjaTrader 8\bin64\rapiplus.dll')
$engineType = $asm.GetType('com.omnesys.rapi.REngine')

foreach ($m in $engineType.GetMethods()) {
    if ($m.Name -eq 'login') {
        Write-Output "METHOD: $($m.Name)"
        foreach ($p in $m.GetParameters()) {
            Write-Output "   PARAM: $($p.Name) : $($p.ParameterType.Name)"
        }
    }
}
