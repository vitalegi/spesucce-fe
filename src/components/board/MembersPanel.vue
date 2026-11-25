<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useConfirm } from 'primevue/useconfirm'
import { useToast } from 'primevue/usetoast'
import Button from 'primevue/button'
import InputText from 'primevue/inputtext'
import Message from 'primevue/message'
import Tag from 'primevue/tag'
import { boardsApi } from '@/api/boards'
import { useBoardsStore } from '@/stores/boards'
import { errorMessage } from '@/composables/errors'
import type { BoardMember, Invite } from '@/types/api'

const props = defineProps<{ boardId: number }>()

const store = useBoardsStore()
const confirm = useConfirm()
const toast = useToast()

const members = ref<BoardMember[]>([])
const invite = ref<Invite | null>(null)
const error = ref<string | null>(null)

const inviteLink = (token: string) => `${window.location.origin}/invite/${token}`

async function load() {
  try {
    members.value = await boardsApi.members(props.boardId)
  } catch (e) {
    error.value = errorMessage(e)
  }
}

async function createInvite() {
  try {
    invite.value = await boardsApi.createInvite(props.boardId)
  } catch (e) {
    error.value = errorMessage(e)
  }
}

async function copyInvite() {
  if (!invite.value) return
  try {
    await navigator.clipboard.writeText(inviteLink(invite.value.token))
    toast.add({ severity: 'success', summary: 'Link copiato', life: 2000 })
  } catch {
    toast.add({
      severity: 'warn',
      summary: 'Copia non riuscita: seleziona il link a mano',
      life: 3000,
    })
  }
}

async function remove(member: BoardMember) {
  try {
    await boardsApi.removeMember(props.boardId, member.userId)
    await load()
  } catch (e) {
    error.value = errorMessage(e)
  }
}

function askRemove(member: BoardMember) {
  confirm.require({
    header: 'Rimuovere il membro?',
    message: `${member.username ?? 'Il membro'} non vedrà più la board. Account e movimenti restano invariati.`,
    rejectProps: { label: 'Annulla', severity: 'secondary', outlined: true },
    acceptProps: { label: 'Rimuovi', severity: 'danger' },
    accept: () => void remove(member),
  })
}

onMounted(load)

defineExpose({ remove })
</script>

<template>
  <div class="panel" data-testid="members-panel">
    <ul class="members">
      <li v-for="member in members" :key="member.userId">
        <span>{{ member.username ?? `utente ${member.userId}` }}</span>
        <Tag
          :value="member.role === 'OWNER' ? 'Owner' : 'Membro'"
          :severity="member.role === 'OWNER' ? 'success' : 'secondary'"
        />
        <Button
          v-if="store.isOwner && member.role !== 'OWNER'"
          icon="pi pi-user-minus"
          aria-label="Rimuovi membro"
          severity="danger"
          text
          data-testid="remove-member"
          @click="askRemove(member)"
        />
      </li>
    </ul>

    <div v-if="store.isOwner" class="invite">
      <Button
        label="Genera link d'invito"
        icon="pi pi-link"
        data-testid="create-invite"
        @click="createInvite"
      />
      <template v-if="invite">
        <div class="invite-link">
          <InputText
            :model-value="inviteLink(invite.token)"
            readonly
            data-testid="invite-link"
            aria-label="Link d'invito"
          />
          <Button
            icon="pi pi-copy"
            aria-label="Copia link"
            severity="secondary"
            @click="copyInvite"
          />
        </div>
        <small
          >Valido una sola volta, scade il
          {{ new Date(invite.expiresAt).toLocaleDateString('it-IT') }}.</small
        >
      </template>
    </div>
    <Message v-if="error" severity="error">{{ error }}</Message>
  </div>
</template>

<style scoped>
.members {
  list-style: none;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.members li {
  display: flex;
  align-items: center;
  gap: 0.75rem;
}

.invite {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 0.5rem;
  margin-top: 1.5rem;
}

.invite-link {
  display: flex;
  gap: 0.5rem;
  width: 100%;
  max-width: 36rem;
}

.invite-link :deep(input) {
  flex: 1;
}
</style>
