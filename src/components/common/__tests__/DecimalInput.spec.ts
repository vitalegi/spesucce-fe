import { describe, it, expect } from 'vitest'
import { createPinia } from 'pinia'
import DecimalInput from '../DecimalInput.vue'
import { mountWithApp } from '@/test/mount'

/** Scrive nel campo come l'utente e lo lascia (il valore si applica all'uscita dal campo). */
async function typeAndLeave(props: Record<string, unknown>, text: string) {
  const wrapper = mountWithApp(DecimalInput, {
    pinia: createPinia(),
    props: { modelValue: null, ...props },
  })
  const input = wrapper.find('input')
  await input.setValue(text)
  await input.trigger('blur')
  const emitted = wrapper.emitted('update:modelValue') ?? []
  return { input, last: emitted.at(-1)?.[0] }
}

describe('DecimalInput', () => {
  describe('given an amount field', () => {
    describe('when an amount with cents is typed', () => {
      it('then the cents are kept and not rounded to the unit', async () => {
        const { input, last } = await typeAndLeave({}, '8,50')

        expect(last).toBe(8.5)
        expect((input.element as HTMLInputElement).value).toBe('8,50')
      })
    })

    describe('when more than two decimals are typed', () => {
      it('then the amount is rounded to the cent', async () => {
        const { last } = await typeAndLeave({}, '10,456')

        expect(last).toBe(10.46)
      })
    })

    describe('when the decimal point of a non Italian keyboard is pressed', () => {
      it('then it is used as the decimal separator', async () => {
        const wrapper = mountWithApp(DecimalInput, {
          pinia: createPinia(),
          props: { modelValue: null },
        })
        const input = wrapper.find('input')
        await input.setValue('12')
        ;(input.element as HTMLInputElement).setSelectionRange(2, 2)

        await input.trigger('keydown', { key: '.' })
        ;(input.element as HTMLInputElement).value += '34'
        await input.trigger('input')
        await input.trigger('blur')

        expect(wrapper.emitted('update:modelValue')?.at(-1)?.[0]).toBe(12.34)
      })
    })
  })

  describe('given a percentage field with six decimals', () => {
    describe('when a periodic share is typed', () => {
      it('then all six decimals are kept', async () => {
        const { last } = await typeAndLeave(
          { minFractionDigits: 0, maxFractionDigits: 6 },
          '33,333333',
        )

        expect(last).toBe(33.333333)
      })
    })
  })
})
