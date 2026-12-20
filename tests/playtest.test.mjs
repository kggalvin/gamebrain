import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,existsSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {guides} from '../playtest/guide.js'
import {games,clean,summarize,brief} from '../graphogram/games/signals.js'

const home=new URL('../playtest/index.html',import.meta.url)
const read=url=>readFileSync(url,'utf8')
const menu=read(home)
test('Stable game IDs map to flat entry points and complete help',()=>{
 const rows=Array.from(menu.matchAll(/<(?:tr class="game"|li>)[\s\S]*?<a href="([^"]+)"[\s\S]*?data-rate="([^"]+)"/g))
 assert.equal(rows.length,Object.keys(games).length)
 assert.deepEqual(rows.map(r=>r[2]).sort(),Object.keys(guides).sort())
 for(const [,href,id] of rows){
   assert.match(href,/^\.\/[a-z-]+\.html(#[a-z]+)?$/)
   const url=new URL(href,home)
   const html=read(url)
   if(!url.hash) assert.ok(html.toLowerCase().includes(games[id].title.toLowerCase()),id)
   else assert.equal(url.hash,'#'+id)
   if(id!=='hmm')assert.doesNotMatch(html,/hmmms\.svg|Sherlock Hmmms/i)
   for(const prop of ['steps','tech','ideas'])assert.ok(guides[id][prop].every(line=>line.trim())&&guides[id][prop].length)
   const base=new URL(html.match(/<base href="([^"]+)"/)?.[1]||'./',url)
   for(const [,path]of html.matchAll(/(?:src|href)="([^"]+)"/g)){
     if(/^(?:https?:|data:|#)/.test(path)||path===html.match(/<base href="([^"]+)"/)?.[1])continue
     assert.ok(existsSync(new URL(path,base)),id+' missing '+path)
   }
 }
})
test('Refreshing shared pages leaves the published entries unchanged',()=>{
 execFileSync(process.execPath,['scripts/entries.mjs','--check'],{cwd:new URL('..',import.meta.url)})
})
test('Old survey labels still load after renaming and separating games',()=>{
 const record={v:1, id:'b'.repeat(32),build:'2026.12.20.1', updated:new Date().toISOString(),stars:5,note:'Do not include this text'}
 const summary=summarize([clean({...record,game:'trail',keep:['Compare clues']}),clean({...record,id:'a'.repeat(32),game:'assemblage'})])
 assert.deepEqual(summary.games.map(r=>r.title).sort(),['Ant Farm','outta body'])
 assert.ok(!brief(summary).includes(record.note))
})
