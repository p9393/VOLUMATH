$asm = [System.Reflection.Assembly]::LoadFrom('C:\Program Files (x86)\NinjaTrader 8\bin64\NinjaTrader.Rithmic.dll')
$type = $asm.GetType('NinjaTrader.Rithmic.Adapter')

# Let's inspect all methods in Adapter and see which one writes to mdPoint or engineParams
$mdField = $type.GetField('mdPoint', [System.Reflection.BindingFlags]'NonPublic,Instance')
$epField = $type.GetField('engineParams', [System.Reflection.BindingFlags]'NonPublic,Instance')

foreach ($m in $type.GetMethods([System.Reflection.BindingFlags]'Public,NonPublic,Instance,Static')) {
    $body = $m.GetMethodBody()
    if ($body) {
        $bytes = $body.GetILAsByteArray()
        for ($i = 0; $i -lt $bytes.Length - 4; $i++) {
            if ($bytes[$i] -in 0x7D, 0x80) { # stfld, stsfld
                $token = [System.BitConverter]::ToInt32($bytes, $i + 1)
                try {
                    $f = $type.Module.ResolveField($token)
                    if ($f.Name -in 'mdPoint', 'engineParams', 'tsPoint', 'pnlPoint') {
                        Write-Output "Method $($m.Name) writes to $($f.Name)"
                    }
                } catch {}
            }
        }
    }
}
