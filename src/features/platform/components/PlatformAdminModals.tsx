// src/features/platform/components/PlatformAdminModals.tsx
import React from 'react';
import { Toast } from '@/components/ui/Toast';
import type { usePlatformAdmin } from '../hooks/use-platform-admin';
import { ChangeMemberRoleModal } from './ChangeMemberRoleModal';
import { ConfirmPlatformActionModal } from './ConfirmPlatformActionModal';
import { CreateTenantModal } from './CreateTenantModal';
import { CreateTenantUserModal } from './CreateTenantUserModal';
import { InviteUserModal } from './InviteUserModal';
import { RoleEditorModal } from './RoleEditorModal';
import { TenantDetailModal } from './TenantDetailModal';
import { TenantUserDetailModal } from './TenantUserDetailModal';

type Admin = ReturnType<typeof usePlatformAdmin>;

export function PlatformAdminModals({ admin }: { admin: Admin }) {
  return (
    <>
      <CreateTenantModal
        visible={admin.createTenantVisible}
        onClose={() => admin.setCreateTenantVisible(false)}
        onCreated={(msg) => admin.showToast(msg, 'success')}
      />

      <InviteUserModal
        visible={admin.inviteUserVisible}
        activeTenantName={admin.activeTenant?.name || 'Empresa Actual'}
        roles={admin.roles}
        onClose={() => admin.setInviteUserVisible(false)}
        onInvited={(email) => admin.showToast(`Invitación enviada a ${email}`, 'success')}
      />

      <ChangeMemberRoleModal
        visible={Boolean(admin.editingMember)}
        member={admin.editingMember}
        roles={admin.roles}
        onClose={() => admin.setEditingMember(null)}
        onUpdated={(m) => admin.showToast(`Rol de ${m.name} actualizado a ${m.role.name}`, 'success')}
      />

      <TenantUserDetailModal
        visible={Boolean(admin.detailMember)}
        member={admin.detailMember}
        roles={admin.roles}
        isCurrentUser={admin.detailMember?.userId === admin.user?.id}
        canEdit={admin.canInvite}
        onClose={() => admin.setDetailMember(null)}
        onLoadDetail={admin.getMemberProfile}
        onSave={async (uid, payload) => {
          const updated = await admin.updateMemberProfile(uid, payload);
          admin.showToast(`Usuario ${updated.name} actualizado correctamente`, 'success');
          return updated;
        }}
        onSendPasswordReset={admin.sendMemberPasswordReset}
      />

      <CreateTenantUserModal
        visible={admin.createUserVisible}
        tenantName={admin.activeTenant?.name || 'Empresa Activa'}
        roles={admin.roles}
        onClose={() => admin.setCreateUserVisible(false)}
        onCreated={(res) => {
          admin.showToast(
            res.emailSent
              ? `Usuario ${res.member.name} creado e invitación enviada`
              : `Usuario ${res.member.name} creado correctamente`,
            'success'
          );
        }}
      />

      <TenantDetailModal
        visible={Boolean(admin.selectedTenantId)}
        tenantId={admin.selectedTenantId}
        onClose={() => admin.setSelectedTenantId(null)}
        loadOverview={admin.getTenantOverview}
        onResendOwnerInvitation={async (tid) => {
          const res = await admin.resendOwnerInvitation(tid);
          admin.showToast(`Invitación reenviada a ${res.email}`, 'success');
        }}
        onDeleteTenant={async (tid) => {
          await admin.deleteTenant(tid);
          admin.showToast('Tenant eliminado correctamente', 'success');
        }}
      />

      <RoleEditorModal
        visible={admin.roleEditorVisible}
        role={admin.editingRole}
        permissions={admin.permissions}
        loading={admin.roleEditorLoading}
        onClose={() => {
          admin.setRoleEditorVisible(false);
          admin.setEditingRole(null);
        }}
        onSubmit={async (input) => {
          admin.setRoleEditorLoading(true);
          try {
            const role = admin.editingRole?.id
              ? await admin.updateRole(admin.editingRole.id, input)
              : await admin.createRole(input);
            admin.showToast(
              `Rol ${role.name} ${admin.editingRole?.id ? 'actualizado' : 'creado'}`,
              'success'
            );
          } finally {
            admin.setRoleEditorLoading(false);
          }
        }}
      />

      <ConfirmPlatformActionModal
        visible={Boolean(admin.pendingConfirm)}
        title={admin.confirmModalCopy.title}
        description={admin.confirmModalCopy.description}
        confirmLabel={admin.confirmModalCopy.confirmLabel}
        destructive={admin.confirmModalCopy.destructive}
        loading={admin.confirmLoading}
        onCancel={() => admin.setPendingConfirm(null)}
        onConfirm={admin.handleConfirmAction}
      />

      <Toast
        visible={admin.toastVisible}
        message={admin.toastMessage}
        type={admin.toastType}
        onDismiss={() => admin.setToastVisible(false)}
        testID="platform-admin-toast"
      />
    </>
  );
}
