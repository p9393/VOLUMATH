try {
    # Add resolver for dependencies
    [System.AppDomain]::CurrentDomain.add_AssemblyResolve({
        param($sender, $args)
        $name = ($args.Name -split ',')[0]
        $path = "C:\Program Files (x86)\NinjaTrader 8\bin64\$name.dll"
        if (Test-Path $path) {
            return [System.Reflection.Assembly]::LoadFrom($path)
        }
        return $null
    })

    $asm = [System.Reflection.Assembly]::LoadFrom('C:\Program Files (x86)\NinjaTrader 8\bin64\NinjaTrader.Rithmic.dll')
    $type = $asm.GetType('NinjaTrader.Rithmic.Adapter')
    $instance = [System.Activator]::CreateInstance($type)
    Write-Output "NinjaTrader.Rithmic.Adapter instantiated successfully!"
    Write-Output "Fields after instantiation:"
    foreach ($f in $type.GetFields([System.Reflection.BindingFlags]'NonPublic,Instance')) {
        $val = $f.GetValue($instance)
        Write-Output "  $($f.Name) = $val"
    }
} catch {
    Write-Output "Error: $_"
    if ($_.Exception.InnerException) {
        Write-Output "Inner: $($_.Exception.InnerException)"
    }
}
