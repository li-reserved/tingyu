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
!define MUI_WELCOMEPAGE_TITLE "欢迎安装汀屿 4.10.1"
!define MUI_WELCOMEPAGE_TEXT "25 款动态壁纸与台球游戏，全部在本地运行。$\r$\n$\r$\n安装程序将为当前用户安装汀屿，并在桌面和开始菜单创建快捷方式。$\r$\n$\r$\n更新时会先关闭已运行的汀屿。"
!define MUI_FINISHPAGE_RUN "$INSTDIR\Tingyu.exe"
!define MUI_FINISHPAGE_RUN_TEXT "启动汀屿"
!define MUI_FINISHPAGE_TEXT "点击「完成」即可使用。关闭窗口后，右下角托盘图标可用于暂停、重新打开或退出。"
Name "汀屿 4.10.1"
OutFile "${OUTPUT}"
InstallDir "$LOCALAPPDATA\Programs\Tingyu"
VIProductVersion "4.10.1.0"
VIAddVersionKey /LANG=2052 "FileDescription" "汀屿 · Windows 离线安装程序"
VIAddVersionKey /LANG=2052 "ProductName" "汀屿"
VIAddVersionKey /LANG=2052 "FileVersion" "4.10.1"
VIAddVersionKey /LANG=2052 "LegalCopyright" "Tingyu · GPLv3"
!insertmacro MUI_PAGE_WELCOME
!insertmacro MUI_PAGE_INSTFILES
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "SimpChinese"
Var AutoUpdate
Var Work
Var Attempts
Function .onInit
  StrCpy $AutoUpdate 0
  ReadINIStr $0 "$EXEDIR\Tingyu.update" "Update" "Version"
  StrCmp $0 "4.10.1" 0 normal
  StrCpy $INSTDIR "$LOCALAPPDATA\Programs\Tingyu"
  IfFileExists "$INSTDIR\Tingyu.exe" 0 normal
  StrCpy $AutoUpdate 1
  SetSilent silent
  normal:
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
Function RemoveStagedFiles
  ; Delete only packaged files. Preserve anything unrecognized.
  Push $INSTDIR
  StrCpy $INSTDIR $0
  !include "${BUILD}/remove.nsh"
  Delete "$INSTDIR\Uninstall.exe"
  RMDir "$INSTDIR"
  Pop $INSTDIR
FunctionEnd

Function .onInstFailed
  StrCmp $AutoUpdate 1 0 done
  SetOutPath "$TEMP"
  StrCmp $Work "" report
  StrCpy $0 "$Work\new"
  Call RemoveStagedFiles
  RMDir "$Work"
  report:
  MessageBox MB_OK|MB_ICONEXCLAMATION "更新失败，请检查磁盘空间和安装目录权限。原版本已保留。"
  done:
FunctionEnd

Section
  SetShellVarContext current
  SetRegView 64
  ${If} $AutoUpdate == 1
    ClearErrors
    GetTempFileName $1 "$LOCALAPPDATA\Programs"
    IfErrors failed
    Delete "$1"
    CreateDirectory "$1"
    IfErrors failed
    StrCpy $Work $1
    SetOutPath "$Work\new"
    IfErrors failed
  ${Else}
    !insertmacro CloseApp
    SetOutPath "$INSTDIR"
  ${EndIf}
  ClearErrors
  File /r "${BUILD}/stage/*"
  IfErrors failed
  WriteUninstaller "$OUTDIR\Uninstall.exe"
  IfErrors failed
  ${If} $AutoUpdate == 1
    SetOutPath "$TEMP"
    ; Do not stop the old process until extraction has succeeded.
    StrCpy $2 0
    ExecWait '"$INSTDIR\Tingyu.exe" --quit'
    Sleep 1200
    tryMove:
    ClearErrors
    Rename "$INSTDIR" "$Work\old"
    IfErrors 0 moved
    IntOp $2 $2 + 1
    Sleep 350
    IntCmp $2 40 resume tryMove resume
    moved:
    ClearErrors
    Rename "$Work\new" "$INSTDIR"
    IfErrors restoreOld
    SetOutPath "$INSTDIR"
    ClearErrors
    Exec '"$INSTDIR\Tingyu.exe" --updated'
    IfErrors rollback
    StrCpy $Attempts 0
    waitReady:
    Sleep 500
    IfFileExists "$INSTDIR\Tingyu.ready" started
    IntOp $Attempts $Attempts + 1
    IntCmp $Attempts 90 timeout waitReady timeout
    timeout:
    ExecWait '"$INSTDIR\Tingyu.exe" --quit'
    Sleep 1500
    rollback:
    SetOutPath "$TEMP"
    ClearErrors
    Rename "$INSTDIR" "$Work\new"
    IfErrors failed
    restoreOld:
    ClearErrors
    Rename "$Work\old" "$INSTDIR"
    IfErrors failed
    resume:
    Exec '"$INSTDIR\Tingyu.exe"'
    Goto failed
    started:
    Delete "$INSTDIR\Tingyu.ready"
    StrCpy $0 "$Work\old"
    Call RemoveStagedFiles
    RMDir "$Work"
    Delete "$EXEDIR\Tingyu.update"
  ${Else}
  CreateShortCut "$DESKTOP\汀屿.lnk" "$INSTDIR\Tingyu.exe"
  CreateShortCut "$SMPROGRAMS\汀屿.lnk" "$INSTDIR\Tingyu.exe"
  ${EndIf}
  WriteRegStr HKCU "${KEY}" "DisplayName" "汀屿"
  WriteRegStr HKCU "${KEY}" "DisplayVersion" "4.10.1"
  WriteRegStr HKCU "${KEY}" "DisplayIcon" "$INSTDIR\Tingyu.exe"
  WriteRegStr HKCU "${KEY}" "InstallLocation" "$INSTDIR"
  WriteRegStr HKCU "${KEY}" "UninstallString" '"$INSTDIR\Uninstall.exe"'
  WriteRegDWORD HKCU "${KEY}" "NoModify" 1
  WriteRegDWORD HKCU "${KEY}" "NoRepair" 1
  Goto installed
  failed:
  Abort
  installed:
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
