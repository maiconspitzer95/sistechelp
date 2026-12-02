$ErrorActionPreference = 'Stop'
Set-Location -LiteralPath (Split-Path $PSScriptRoot -Parent)
# Run in the normal user terminal. PM2 control is unavailable in the restricted agent environment.
$pm2Json = pm2 jlist | Out-String
if ($LASTEXITCODE -ne 0) { throw 'Não foi possível consultar o PM2.' }
$processJson = $pm2Json | node -e "let input=''; process.stdin.setEncoding('utf8'); process.stdin.on('data', chunk => input += chunk); process.stdin.on('end', () => { try { const rows=JSON.parse(input.replace(/^\uFEFF/, '')); if (!Array.isArray(rows)) throw Error('Expected PM2 process array'); process.stdout.write(JSON.stringify(rows.map(p => ({name:p.name, pm2_env:{pm_exec_path:p.pm2_env && p.pm2_env.pm_exec_path}})))); } catch (error) { console.error('Invalid PM2 JSON: ' + error.message); process.exitCode=1; } });"
if ($LASTEXITCODE -ne 0) { throw 'Falha ao interpretar os processos do PM2. Nenhum servico foi interrompido.' }
$processes = $processJson | ConvertFrom-Json
$target = @($processes | Where-Object { $_.name -eq 'sic' })
if ($target.Count -ne 1) { throw 'O processo sic não foi identificado de forma única.' }
$expected = [IO.Path]::GetFullPath((Join-Path (Get-Location) 'server.js'))
if ([IO.Path]::GetFullPath($target[0].pm2_env.pm_exec_path) -ne $expected) { throw 'O processo sic aponta para outro projeto. Atualização interrompida.' }
node server/node_modules/typescript/bin/tsc -p server --pretty false
if ($LASTEXITCODE -ne 0) { throw 'Erro na compilação do backend.' }
node client/node_modules/typescript/bin/tsc -b client --pretty false
if ($LASTEXITCODE -ne 0) { throw 'Erro na compilação do frontend.' }
pm2 stop sic
if ($LASTEXITCODE -ne 0) { throw 'Não foi possível pausar o SIC. Migration não aplicada.' }
node scripts/migrate-stock-v2.js
if ($LASTEXITCODE -ne 0) { throw 'Migration falhou e foi revertida. SIC mantido parado para evitar incompatibilidade; confira o erro antes de reiniciar.' }
Push-Location client
try { node node_modules/vite/bin/vite.js build; if ($LASTEXITCODE -ne 0) { throw 'Build falhou.' } } finally { Pop-Location }
pm2 restart sic --update-env
if ($LASTEXITCODE -ne 0) { throw 'Banco atualizado. Execute pm2 restart sic --update-env após corrigir o PM2.' }
Write-Host 'Estoque v2 ativado. Atualize o navegador com Ctrl+F5.'
