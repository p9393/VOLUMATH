try {
    $asm = [System.Reflection.Assembly]::LoadFrom('C:\Program Files (x86)\NinjaTrader 8\bin64\rapiplus.dll')
    $paramsType = $asm.GetType('com.omnesys.rapi.REngineParams')
    $p = [System.Activator]::CreateInstance($paramsType)
    $p.AppName = "VoluMath"
    $p.AppVersion = "1.0"
    
    Write-Output "REngineParams created successfully!"
    Write-Output "AdmCnnctPt: $($p.AdmCnnctPt)"
    Write-Output "DomainName: $($p.DomainName)"
    Write-Output "DmnSrvrAddr: $($p.DmnSrvrAddr)"
    Write-Output "LicSrvrAddr: $($p.LicSrvrAddr)"
    Write-Output "LocBrokAddr: $($p.LocBrokAddr)"
    Write-Output "LoggerAddr: $($p.LoggerAddr)"

    $engineType = $asm.GetType('com.omnesys.rapi.REngine')
    $engine = [System.Activator]::CreateInstance($engineType, @($p))
    Write-Output "REngine instance created successfully!"
} catch {
    Write-Output "Error: $_"
    if ($_.Exception.InnerException) {
        Write-Output "Inner: $($_.Exception.InnerException)"
    }
}
