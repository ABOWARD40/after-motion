import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import assert from 'node:assert/strict'
import test from 'node:test'
import { easingCurve, importAlightXml, isAlightXml } from './alight.ts'

const fixtures = join(dirname(fileURLToPath(import.meta.url)), '../../../testdata/alight')

test('reconoce y convierte el fixture de transformación', () => {
  const xml = readFileSync(join(fixtures, 'move-transform.xml'), 'utf8')
  assert.equal(isAlightXml(xml), true)
  const imported = importAlightXml(xml)
  assert.equal(imported.project.version, 1)
  assert.equal(imported.report.layers, 1)
  assert.equal(imported.project.items?.[0]?.name, 'Test card')
  assert.equal(imported.project.items?.[0]?.title?.shape?.kind, 'rect')
  assert.equal(imported.report.dropped.length, 0)
})

test('el fixture de efectos deja informe de lo no convertido', () => {
  const xml = readFileSync(join(fixtures, 'effects-fixture.xml'), 'utf8')
  const imported = importAlightXml(xml)
  assert.ok(imported.report.layers >= 1)
  assert.ok(imported.project.clips[0]?.canvas)
})

test('las claves kf y la curva cubicBezier llegan al proyecto', () => {
  const xml = `<?xml version="1.0"?><scene title="Keys" width="1000" height="1000" totalTime="2000" fps="30" amver="1">
    <shape id="7" label="Move" startTime="0" endTime="2000" s=".rect" blending="hard-light">
      <transform>
        <location><kf t="0" v="100,500,0"/><kf t="1" v="900,500,0" e="cubicBezier 0.0 1.0 1.0 1.0"/></location>
        <scale value="1,1"/>
        <opacity value="1"/>
      </transform>
      <effect id="com.alightcreative.effects.gaussianblur"><property name="strength" type="float" value="0.5"/></effect>
      <property name="size" type="vec2" value="200,200"/>
    </shape>
  </scene>`
  const imported = importAlightXml(xml)
  const item = imported.project.items?.[0]
  assert.equal(item?.blend, 'hardlight')
  assert.equal(item?.effects?.[0]?.id, 'blur')
  assert.equal(item?.keys?.length, 2)
  assert.equal(item?.keys?.[1]?.at, 1)
  assert.deepEqual(item?.keys?.[1]?.curve, [0, 1, 1, 1])
  assert.ok(Math.abs((item?.keys?.[0]?.x ?? 0) + 0.4) < 0.001)
})

test('un efecto desconocido queda en el informe', () => {
  const xml = `<scene title="Drop" width="100" height="100" totalTime="1000" fps="30"><shape id="1" startTime="0" endTime="1000" s=".rect"><effect id="com.alightcreative.effects.unknownfx"/></shape></scene>`
  const imported = importAlightXml(xml)
  assert.equal(imported.report.dropped[0]?.effect, 'com.alightcreative.effects.unknownfx')
})

test('la curva de paso se lee', () => {
  assert.deepEqual(easingCurve('cubicBezier 0.42 0 0.58 1'), [0.42, 0, 0.58, 1])
  assert.equal(easingCurve('linear'), undefined)
})
