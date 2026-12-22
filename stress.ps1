$src=(Get-Content Window.cs -Raw).Replace('Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"Tribuna","Profile")','Path.Combine(Environment.CurrentDirectory,"stress-profile")').Replace('core.Navigate(Url);','core.NavigationCompleted+=async(o,e)=>{try{File.WriteAllText("result.txt",await core.ExecuteScriptAsync(File.ReadAllText("stress.js")));}catch(Exception ex){File.WriteAllText("result.txt",ex.ToString());}Close();};core.Navigate(Url);').Replace('MessageBox.Show(e.Message,"Трибуна")','File.WriteAllText("result.txt",e.ToString())')
Set-Content Stress.cs $src -Encoding utf8BOM
$compile=(Get-Content Build.ps1 -First 4) -replace 'TribunaWindow.exe','Stress.exe' -replace ' Window.cs',' Stress.cs'
Set-Content CompileTest.ps1 $compile
./CompileTest.ps1
$p=Start-Process .\Stress.exe -WindowStyle Hidden -PassThru
if($p.WaitForExit(40000)){Get-Content result.txt}else{'timeout'}
