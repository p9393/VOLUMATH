$asm = [System.Reflection.Assembly]::LoadFrom('C:\Program Files (x86)\NinjaTrader 8\bin64\NinjaTrader.Core.dll')
$t = $asm.GetType('NinjaTrader.Cbi.RithmicConnection')
if ($t) {
    Write-Output "Found RithmicConnection: $($t.FullName)"
    foreach ($m in $t.GetMembers()) {
        Write-Output "  $($m.MemberType): $($m.Name)"
    }
} else {
    Write-Output "Not found as type, searching all types in Core for *Rithmic*..."
    foreach ($t2 in $asm.GetTypes()) {
        if ($t2.Name -match 'Rithmic') {
            Write-Output "  $($t2.FullName)"
        }
    }
}
