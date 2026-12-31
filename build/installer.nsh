; Lists Siteline under Windows Settings > Apps > Default apps. Windows leaves the final choice to the person.
!macro customInstall
  WriteRegStr HKCU "Software\Classes\SitelineHTML" "" "Siteline web page"
  WriteRegStr HKCU "Software\Classes\SitelineHTML" "URL Protocol" ""
  WriteRegStr HKCU "Software\Classes\SitelineHTML\DefaultIcon" "" "$INSTDIR\Siteline.exe,0"
  ; "--" ends the options, so a crafted link can't pass any to Chromium
  WriteRegStr HKCU "Software\Classes\SitelineHTML\shell\open\command" "" '"$INSTDIR\Siteline.exe" -- "%1"'
  WriteRegStr HKCU "Software\Clients\StartMenuInternet\Siteline" "" "Siteline"
  WriteRegStr HKCU "Software\Clients\StartMenuInternet\Siteline\DefaultIcon" "" "$INSTDIR\Siteline.exe,0"
  WriteRegStr HKCU "Software\Clients\StartMenuInternet\Siteline\shell\open\command" "" '"$INSTDIR\Siteline.exe"'
  WriteRegStr HKCU "Software\Clients\StartMenuInternet\Siteline\Capabilities" "ApplicationName" "Siteline"
  WriteRegStr HKCU "Software\Clients\StartMenuInternet\Siteline\Capabilities" "ApplicationDescription" "A Chromium browser with a bridge to Safari on iPhone"
  WriteRegStr HKCU "Software\Clients\StartMenuInternet\Siteline\Capabilities" "ApplicationIcon" "$INSTDIR\Siteline.exe,0"
  WriteRegStr HKCU "Software\Clients\StartMenuInternet\Siteline\Capabilities\StartMenu" "StartMenuInternet" "Siteline"
  WriteRegStr HKCU "Software\Clients\StartMenuInternet\Siteline\Capabilities\URLAssociations" "http" "SitelineHTML"
  WriteRegStr HKCU "Software\Clients\StartMenuInternet\Siteline\Capabilities\URLAssociations" "https" "SitelineHTML"
  WriteRegStr HKCU "Software\RegisteredApplications" "Siteline" "Software\Clients\StartMenuInternet\Siteline\Capabilities"
  System::Call 'shell32::SHChangeNotify(i 0x08000000, i 0, i 0, i 0)'
!macroend
!macro customUnInstall
  ${ifNot} ${isUpdated}
    DeleteRegValue HKCU "Software\RegisteredApplications" "Siteline"
    DeleteRegKey HKCU "Software\Clients\StartMenuInternet\Siteline"
    DeleteRegKey HKCU "Software\Classes\SitelineHTML"
    System::Call 'shell32::SHChangeNotify(i 0x08000000, i 0, i 0, i 0)'
  ${endIf}
!macroend
