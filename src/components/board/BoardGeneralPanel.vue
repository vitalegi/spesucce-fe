<script setup lang="ts">
import { ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { useConfirm } from 'primevue/useconfirm'
import { useToast } from 'primevue/usetoast'
import Button from 'primevue/button'
import InputText from 'primevue/inputtext'
import Select from 'primevue/select'
import Message from 'primevue/message'
import { boardsApi } from '@/api/boards'
import { useBoardsStore } from '@/stores/boards'
import { errorMessage } from '@/composables/errors'
import { CURRENCIES } from '@/constants'

const props = defineProps<{ boardId: number }>()

const store = useBoardsStore()
const router = useRouter()
const confirm = useConfirm()
const toast = useToast()

const name = ref('')
const currency = ref('EUR')
const error = ref<string | null>(null)
const saving = ref(false)

watch(
  () => store.currentBoard,
  (board) => {
    if (board) {
      name.value = board.name
      currency.value = board.currency
    }
  },
  { immediate: true },
)

async function save() {
  saving.value = true
  error.value = null
  try {
    store.upsert(
      await boardsApi.update(props.boardId, { name: name.value.trim(), currency: currency.value }),
    )
    toast.add({ severity: 'success', summary: 'Board aggiornata', life: 2500 })
  } catch (e) {
    error.value = errorMessage(e)
  } finally {
    saving.value = false
  }
}

function askDelete() {
  confirm.require({
    header: 'Cancellare la board?',
    message:
      'La board sparirà per tutti i membri e verrà eliminata definitivamente dopo 30 giorni.',
    icon: 'pi pi-exclamation-triangle',
    rejectProps: { label: 'Annulla', severity: 'secondary', outlined: true },
    acceptProps: { label: 'Cancella', severity: 'danger' },
    accept: () => void remove(),
  })
}

async function remove() {
  try {
    await boardsApi.remove(props.boardId)
    store.removeLocal(props.boardId)
    await router.push({ name: 'boards' })
  } catch (e) {
    error.value = errorMessage(e)
  }
}
</script>

<template>
  <div class="panel" data-testid="board-general">
    <form class="form" @submit.prevent="save">
      <label>
        Nome
        <InputText v-model="name" :disabled="!store.isOwner" maxlength="100" />
      </label>
      <label>
        Valuta
        <Select v-model="currency" :options="CURRENCIES" :disabled="!store.isOwner" />
      </label>
      <Button
        v-if="store.isOwner"
        type="submit"
        label="Salva"
        :loading="saving"
        :disabled="!name.trim()"
      />
    </form>
    <Message v-if="!store.isOwner" severity="info">Solo l'owner può modificare la board.</Message>
    <Message v-if="error" severity="error">{{ error }}</Message>

    <div v-if="store.isOwner" class="danger-zone">
      <Button
        label="Cancella board"
        icon="pi pi-trash"
        severity="danger"
        outlined
        @click="askDelete"
      />
    </div>
  </div>
</template>

<style scoped>
.form {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  gap: 0.75rem;
}

.form label {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
}

.danger-zone {
  margin-top: 2rem;
}
</style>
