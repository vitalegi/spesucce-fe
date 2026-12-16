<script setup lang="ts">
import { useToast } from '@nuxt/ui/composables'
import AppTag from '@/components/common/AppTag.vue'
import AppMessage from '@/components/common/AppMessage.vue'
import { onMounted, ref } from 'vue'
import { useConfirm } from '@/composables/confirm'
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
    toast.add({ color: 'success', title: 'Link copiato', duration: 2000 })
  } catch {
    toast.add({
      color: 'warning',
      title: 'Copia non riuscita: seleziona il link a mano',
      duration: 3000,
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
    message: `${member.displayName ?? member.username ?? 'Il membro'} non vedrà più la board. Account e movimenti restano invariati.`,
    acceptLabel: 'Rimuovi',
    danger: true,
    accept: () => void remove(member),
  })
}

onMounted(load)

const memberName = (m: BoardMember) => m.displayName ?? m.username ?? `utente ${m.userId}`

defineExpose({ remove })
</script>

<template>
  <div class="panel" data-testid="members-panel">
    <ul class="members">
      <li v-for="member in members" :key="member.userId">
        <span>{{ memberName(member) }}</span>
        <AppTag
          :value="member.role === 'OWNER' ? 'Owner' : 'Membro'"
          :severity="member.role === 'OWNER' ? 'success' : 'secondary'"
        />
        <UButton
          v-if="store.isOwner && member.role !== 'OWNER'"
          icon="i-lucide-user-minus"
          aria-label="Rimuovi membro"
          color="error"
          variant="ghost"
          data-testid="remove-member"
          @click="askRemove(member)"
        />
      </li>
    </ul>

    <div v-if="store.isOwner" class="invite">
      <UButton
        label="Genera link d'invito"
        icon="i-lucide-link"
        data-testid="create-invite"
        @click="createInvite"
      />
      <template v-if="invite">
        <div class="invite-link">
          <UInput
            :model-value="inviteLink(invite.token)"
            readonly
            data-testid="invite-link"
            aria-label="Link d'invito"
          />
          <UButton
            icon="i-lucide-copy"
            aria-label="Copia link"
            color="neutral"
            @click="copyInvite"
          />
        </div>
        <small
          >Valido una sola volta, scade il
          {{ new Date(invite.expiresAt).toLocaleDateString('it-IT') }}.</small
        >
      </template>
    </div>
    <AppMessage v-if="error" severity="error">{{ error }}</AppMessage>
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
