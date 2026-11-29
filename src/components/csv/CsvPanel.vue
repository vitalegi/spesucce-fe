<script setup lang="ts">
import { computed, ref } from 'vue'
import Button from 'primevue/button'
import Select from 'primevue/select'
import Textarea from 'primevue/textarea'
import Message from 'primevue/message'
import { csvApi } from '@/api/csv'
import { ApiError } from '@/apiClient'
import { useBoardsStore } from '@/stores/boards'
import { useRegistryStore } from '@/stores/registry'
import { errorMessage } from '@/composables/errors'
import { downloadText } from '@/composables/download'
import type { CsvExportKind, ImportFormat, ImportResult, LineMessage } from '@/types/api'

const boards = useBoardsStore()
const registry = useRegistryStore()

const FORMATS: { label: string; value: ImportFormat; hint: string }[] = [
  {
    label: 'Spesucce · movimenti',
    value: 'entries',
    hint: "date;account;category;type;amount;description;tags;cashflowMonths (come l'export)",
  },
  {
    label: 'Spesucce · trasferimenti',
    value: 'transfers',
    hint: "date;fromAccount;toAccount;amount;description (come l'export)",
  },
  {
    label: 'cosucce',
    value: 'cosucce',
    hint: "righe copiate dal foglio (gg/mm/aaaa, importo, categoria, descrizione, username separati da tab) oppure l'export di cosucce",
  },
  {
    label: 'budget-buddy',
    value: 'budget-buddy',
    hint: "backup dell'app (Impostazioni → Backup/restore: file .txt con il JSON) oppure CSV date;debit account;credit account;category;amount;currency;description",
  },
]
const FILE_NAMES: Record<CsvExportKind, string> = {
  entries: 'movimenti',
  transfers: 'trasferimenti',
}

const format = ref<ImportFormat>('entries')
const text = ref('')
const importing = ref(false)
const result = ref<ImportResult | null>(null)
const errors = ref<LineMessage[]>([])
const error = ref<string | null>(null)
const exporting = ref<CsvExportKind | null>(null)

const hint = computed(() => FORMATS.find((f) => f.value === format.value)?.hint ?? '')
const slug = computed(() =>
  (boards.currentBoard?.name ?? 'board')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, ''),
)

async function exportCsv(kind: CsvExportKind) {
  if (boards.currentBoardId === null) return
  exporting.value = kind
  error.value = null
  try {
    const csv = await csvApi.exportCsv(boards.currentBoardId, kind)
    downloadText(`${slug.value}-${FILE_NAMES[kind]}.csv`, csv, 'text/csv;charset=utf-8')
  } catch (e) {
    error.value = errorMessage(e)
  } finally {
    exporting.value = null
  }
}

async function readFile(event: Event) {
  const file = (event.target as HTMLInputElement).files?.[0]
  if (file) text.value = await file.text()
}

function lineErrors(e: unknown): LineMessage[] {
  if (e instanceof ApiError && e.status === 400 && e.body && typeof e.body === 'object') {
    const list = (e.body as { errors?: unknown }).errors
    if (Array.isArray(list)) return list as LineMessage[]
  }
  return []
}

async function runImport() {
  const boardId = boards.currentBoardId
  if (boardId === null || text.value.trim() === '') return
  importing.value = true
  result.value = null
  errors.value = []
  error.value = null
  try {
    result.value = await csvApi.importText(boardId, format.value, text.value)
    text.value = ''
    // account, categorie e tag creati al volo: le anagrafiche vanno ricaricate
    await registry.load(boardId).catch(() => undefined)
  } catch (e) {
    errors.value = lineErrors(e)
    if (errors.value.length === 0) error.value = errorMessage(e)
  } finally {
    importing.value = false
  }
}

const lineLabel = (m: LineMessage) => (m.line > 0 ? `Riga ${m.line}: ${m.message}` : m.message)

defineExpose({ format, text, exportCsv, runImport })
</script>

<template>
  <h2>Export</h2>
  <p class="hint">
    CSV separato da ";" (date ISO, importi con il punto), apribile con un foglio di calcolo. Le
    occorrenze delle ricorrenze non sono incluse.
  </p>
  <div class="row">
    <Button
      label="Movimenti"
      icon="pi pi-download"
      outlined
      :loading="exporting === 'entries'"
      @click="exportCsv('entries')"
    />
    <Button
      label="Trasferimenti"
      icon="pi pi-download"
      outlined
      :loading="exporting === 'transfers'"
      @click="exportCsv('transfers')"
    />
  </div>
  <Message v-if="error" severity="error">{{ error }}</Message>

  <section v-if="boards.isOwner" data-testid="csv-import">
    <h2>Import</h2>
    <p class="hint">
      Account, categorie e tag mancanti vengono creati. L'import è tutto o niente: con anche una
      sola riga errata non si importa nulla.
    </p>
    <label class="field">
      Formato
      <Select
        v-model="format"
        :options="FORMATS"
        option-label="label"
        option-value="value"
        class="format"
      />
      <small class="hint">{{ hint }}</small>
    </label>
    <label class="field">
      Testo (incolla qui le righe copiate da un foglio di calcolo) oppure scegli un file
      <Textarea v-model="text" rows="8" class="text" spellcheck="false" />
    </label>
    <div class="row">
      <input
        type="file"
        accept=".csv,.tsv,.txt,.json,text/csv,text/plain,application/json"
        @change="readFile"
      />
      <Button
        label="Importa"
        icon="pi pi-upload"
        :loading="importing"
        :disabled="text.trim() === ''"
        data-testid="csv-import-run"
        @click="runImport"
      />
    </div>
    <Message v-if="result" severity="success">
      Importati {{ result.entries }} movimenti e {{ result.transfers }} trasferimenti; creati
      {{ result.createdAccounts }} account, {{ result.createdCategories }} categorie e
      {{ result.createdTags }} tag.
    </Message>
    <Message v-if="result && result.skipped.length > 0" severity="warn">
      Righe non importate (da gestire a mano):
      <ul>
        <li v-for="m in result.skipped" :key="m.line">{{ lineLabel(m) }}</li>
      </ul>
    </Message>
    <Message v-if="errors.length > 0" severity="error">
      Nessuna riga importata. Correggi:
      <ul>
        <li v-for="m in errors" :key="`${m.line}-${m.message}`">{{ lineLabel(m) }}</li>
      </ul>
    </Message>
  </section>
</template>

<style scoped>
.hint {
  color: var(--p-text-muted-color);
  font-size: 0.9rem;
}

.row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem;
  margin-bottom: 1rem;
}

.field {
  display: flex;
  flex-direction: column;
  gap: 0.3rem;
  margin-bottom: 1rem;
}

.format {
  max-width: 22rem;
}

.text {
  width: 100%;
  font-family: ui-monospace, monospace;
}
</style>
