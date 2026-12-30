; Installer for the current user only (no administrator needed). Built by compilar.ps1
#ifndef Nome
  #define Nome "Timeless Jewels"
  #define Id "{{6B0D6B0E-0B53-4E0E-9C1B-6E0A5C0F7D31}"
#endif
[Setup]
AppId={#Id}
AppName={#Nome}
AppVersion={#Versao}
AppVerName={#Nome} {#Versao}
AppPublisher=william-navarro
AppPublisherURL=https://github.com/william-navarro/timeless-jewels
DefaultDirName={localappdata}\Programs\{#Nome}
DisableProgramGroupPage=yes
DisableDirPage=auto
PrivilegesRequired=lowest
ArchitecturesAllowed=x64compatible
ArchitecturesInstallIn64BitMode=x64compatible
MinVersion=10.0.17763
SetupIconFile={#Origem}\icone.ico
UninstallDisplayIcon={app}\Timeless Jewels.exe
WizardStyle=modern
Compression=lzma2/max
SolidCompression=yes
SetupMutex=TimelessJewelsSetup
CloseApplications=yes
RestartApplications=no
OutputDir={#Saida}
OutputBaseFilename=Timeless-Jewels-Setup-{#Versao}

[Tasks]
Name: desktop; Description: "Create a &desktop shortcut"

[Files]
Source: "{#Origem}\programa\*"; DestDir: "{app}"; Flags: recursesubdirs ignoreversion

[Icons]
Name: "{userprograms}\{#Nome}"; Filename: "{app}\Timeless Jewels.exe"
Name: "{userdesktop}\{#Nome}"; Filename: "{app}\Timeless Jewels.exe"; Tasks: desktop

[Run]
Filename: "{app}\Timeless Jewels.exe"; Description: "Open {#Nome}"; Flags: nowait postinstall skipifsilent
Filename: "{app}\Timeless Jewels.exe"; Flags: nowait; Check: Reabre

[Code]
function Reabre: Boolean;
begin
  Result := WizardSilent and (ExpandConstant('{param:RELAUNCH|0}') = '1');
end;

function InitializeSetup: Boolean;
var I: Integer;
begin
  { an update starts while the program is still closing }
  for I := 1 to 60 do if CheckForMutexes('TimelessJewelsApp') and WizardSilent then Sleep(250);
  while (not WizardSilent) and CheckForMutexes('TimelessJewelsApp') do
    if MsgBox('Timeless Jewels is open. Close it to continue.', mbInformation, MB_OKCANCEL) = IDCANCEL then begin Result := False; exit; end;
  Result := not CheckForMutexes('TimelessJewelsApp');
end;

procedure CurUninstallStepChanged(S: TUninstallStep);
begin
  if (S = usPostUninstall) and not UninstallSilent and DirExists(ExpandConstant('{localappdata}\TimelessJewels')) then
    if MsgBox('Also delete your saved jewels and searches?', mbConfirmation, MB_YESNO or MB_DEFBUTTON2) = IDYES then
      DelTree(ExpandConstant('{localappdata}\TimelessJewels'), True, True, True);
end;
