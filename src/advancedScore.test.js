import {test} from 'node:test'
import assert from 'node:assert/strict'
import {advanced} from './advancedScore.js'
import {calculateVisitScore} from './visitEngine.js'
test('advanced breakdown is stable, no energy credit for host, preserves legacy visits',()=>{
 const v={outcome:'completed',guest:{stepsTaken:4,health:100},minimumSteps:4,adventure:{sites:[{status:'done',attempts:2,puzzle:{topic:'test',index:4,d:0,revealed:1}}]},gameplayTimer:{elapsedMs:6000},guardian:{difficulty:'normal'}}
 assert.equal(advanced(v),null)
 const base=calculateVisitScore(v).total
 v.relics={}
 v.spectator={energy:50}
 assert.equal(calculateVisitScore(v).total,base+50+50+40+35-4-3)
 assert.deepEqual(calculateVisitScore(v),calculateVisitScore(JSON.parse(JSON.stringify(v))))
 v.outcome='dead'
 assert.equal(advanced(v).lines['ניצחון'],0)
})
