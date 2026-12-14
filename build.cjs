const fs = require('fs')
const path = require('path')
const result = require('esbuild').buildSync({
  entryPoints: ['src/game.js'], bundle:true, minify:true, write:false,
  nodePaths: (process.env.NODE_PATH||'').split(path.delimiter).filter(Boolean),
  target: ['safari16', 'chrome105'], legalComments: 'none'
})
const license = fs.readFileSync('LICENSE','utf8') + '\nThree.js\n' +
  fs.readFileSync(path.resolve(require.resolve('three'),'../../LICENSE'),'utf8')
const markup = fs.readFileSync('src/shell.html', 'utf8')
const js = result.outputFiles[0].text.replace(/<\/script/gi,'<\\/script')
fs.writeFileSync('index.html',markup.replace('<!-- bundle -->',()=>'<!--\n'+license+'-->\n<script>'+js+'</script>'))
console.log('index.html',fs.statSync('index.html').size,'bytes')
