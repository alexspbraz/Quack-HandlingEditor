fx_version 'cerulean'
game 'gta5'
lua54 'yes'

name 'Quack-HandlingEditor'
description 'In-game handling.meta editor (NUI)'
version '1.1.2'

shared_scripts { 'config.lua', 'shared/framework.lua', 'shared/registry.lua' }
client_script 'client/main.lua'
server_scripts { 'server/access.lua', 'server/update.lua', 'server/main.lua' }

ui_page 'html/index.html'
files { 'html/index.html', 'html/style.css', 'html/xml.js', 'html/app.js', 'locales/*.lua' }
