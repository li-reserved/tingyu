Unicode true
RequestExecutionLevel user
ManifestDPIAware true
SetCompressor zlib
!include "MUI2.nsh"
!include "x64.nsh"
!include "WinVer.nsh"
!define NAME "汀屿"
!define KEY "Software\Microsoft\Windows\CurrentVersion\Uninstall\Tingyu"
!define MUI_ICON "${BUILD}/stage/resources/app/Tingyu.ico"
!define MUI_UNICON "${BUILD}/stage/resources/app/Tingyu.ico"
!define MUI_ABORTWARNING
!define MUI_WELCOMEPAGE_TITLE "欢迎安装汀屿 4.9.0"
!define MUI_WELCOMEPAGE_TEXT "25 款动态壁纸与拾贝岛，全部在本地运行。$\r$\n$\r$\n安装程序将为当前用户安装汀屿，并在桌面和开始菜单创建快捷方式。$\r$\n$\r$\n更新时会先关闭已运行的汀屿。"
!define MUI_FINISHPAGE_RUN "$INSTDIR\Tingyu.exe"
!define MUI_FINISHPAGE_RUN_TEXT "启动汀屿"
!define MUI_FINISHPAGE_TEXT "点击「完成」即可使用。关闭窗口后，右下角托盘图标可用于暂停、重新打开或退出。"
Name "汀屿 4.9.0"
OutFile "${OUTPUT}"
InstallDir "$LOCALAPPDATA\Programs\Tingyu"
VIProductVersion "4.9.0.0"
VIAddVersionKey /LANG=2052 "FileDescription" "汀屿 · Windows 离线安装程序"
VIAddVersionKey /LANG=2052 "ProductName" "汀屿"
VIAddVersionKey /LANG=2052 "FileVersion" "4.9.0"
VIAddVersionKey /LANG=2052 "LegalCopyright" "Tingyu · GPLv3"
!insertmacro MUI_PAGE_WELCOME
!insertmacro MUI_PAGE_INSTFILES
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "SimpChinese"
Function .onInit
  ${IfNot} ${RunningX64}
    MessageBox MB_ICONSTOP "请使用 64 位 Windows 10 或 Windows 11。"
    Abort
  ${EndIf}
  ${IfNot} ${AtLeastWin10}
    MessageBox MB_ICONSTOP "请使用 Windows 10 或 Windows 11。"
    Abort
  ${EndIf}
FunctionEnd
!macro CloseApp
  SetShellVarContext current
  SetRegView 64
  IfFileExists "$INSTDIR\Tingyu.exe" 0 done
  ExecWait '"$INSTDIR\Tingyu.exe" --quit'
  Sleep 1200
  retry:
  ClearErrors
  FileOpen $0 "$INSTDIR\Tingyu.exe" a
  IfErrors locked
  FileClose $0
  Goto done
  locked:
  MessageBox MB_RETRYCANCEL|MB_ICONEXCLAMATION "请从托盘退出汀屿，再点击「重试」。" IDRETRY retry
  Abort
  done:
!macroend
Section
  !insertmacro CloseApp
  SetOutPath "$INSTDIR"
  File /r "${BUILD}/stage/*"
  WriteUninstaller "$INSTDIR\Uninstall.exe"
  CreateShortCut "$DESKTOP\汀屿.lnk" "$INSTDIR\Tingyu.exe"
  CreateShortCut "$SMPROGRAMS\汀屿.lnk" "$INSTDIR\Tingyu.exe"
  WriteRegStr HKCU "${KEY}" "DisplayName" "汀屿"
  WriteRegStr HKCU "${KEY}" "DisplayVersion" "4.9.0"
  WriteRegStr HKCU "${KEY}" "DisplayIcon" "$INSTDIR\Tingyu.exe"
  WriteRegStr HKCU "${KEY}" "InstallLocation" "$INSTDIR"
  WriteRegStr HKCU "${KEY}" "UninstallString" '"$INSTDIR\Uninstall.exe"'
  WriteRegDWORD HKCU "${KEY}" "NoModify" 1
  WriteRegDWORD HKCU "${KEY}" "NoRepair" 1
SectionEnd
Section "Uninstall"
  !insertmacro CloseApp
  Delete "$DESKTOP\汀屿.lnk"
  Delete "$SMPROGRAMS\汀屿.lnk"
  DeleteRegKey HKCU "${KEY}"
  !include "${BUILD}/remove.nsh"
  Delete "$INSTDIR\Uninstall.exe"
  RMDir "$INSTDIR"
SectionEnd
