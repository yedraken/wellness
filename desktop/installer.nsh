; Uninstalling also takes Wellness out of the programs that start with Windows. Your data is left where it is.
!macro customUnInstall
  ${ifNot} ${isUpdated}
    DeleteRegValue HKCU "Software\Microsoft\Windows\CurrentVersion\Run" "Wellness"
  ${endIf}
!macroend
