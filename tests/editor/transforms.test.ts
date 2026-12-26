import { describe, expect, it } from 'vitest'
import { KEYS } from 'platejs'
import { createPlateEditor } from 'platejs/react'
import { BasicBlocksKit } from '@/components/editor/plugins/basic-blocks-kit'
import { insertBlock } from '@/components/editor/transforms'

function emptyEditor() {
    const editor = createPlateEditor({ plugins: BasicBlocksKit, value: [{ type: KEYS.p, children: [{ text: '' }] }] })
    editor.tf.select({ path: [0, 0], offset: 0 })
    return editor
}

describe('insertBlock', () => {
    it.each([KEYS.h2, KEYS.blockquote])('puts a %s in place of the empty line', (type) => {
        const editor = emptyEditor()
        insertBlock(editor, type)
        expect(editor.children.map((node) => node.type)).toEqual([type])
    })
})
