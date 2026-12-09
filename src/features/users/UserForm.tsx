import { useWorkspace } from '../../app/context';
import { Failure, Modal } from '../../components/shared';
import { TextField, FormField } from '../../components/forms/FormFields';
import { SelectField } from '../../components/forms/SelectField';
import { useAsyncForm } from '../../components/forms/useAsyncForm';
import { validateUser } from '../../core/model';
import type { Role, User, UserInput, UserStatus } from '../../core/model';
const blank: UserInput = { name: '', email: '', role: 'viewer', status: 'active' };
export function UserForm({
  user,
  onClose,
  onSaved,
}: {
  user: User | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const { t, data } = useWorkspace();
  const form = useAsyncForm<UserInput>(
    user ? { name: user.name, email: user.email, role: user.role, status: user.status } : blank,
    (values) =>
      user ? data.updateUser(user.id, validateUser(values)) : data.createUser(validateUser(values)),
    onSaved,
  );
  return (
    <Modal title={t(user ? 'editUser' : 'addUser')} busy={form.busy} onClose={onClose}>
      <form onSubmit={(event) => void form.submit(event)} className="form-stack">
        {form.error !== null && <Failure error={form.error} />}
        <TextField
          label={t('name')}
          autoFocus
          required
          minLength={2}
          maxLength={100}
          disabled={form.busy}
          value={form.values.name}
          onChange={(event) => form.setField('name', event.target.value)}
        />
        <TextField
          label={t('email')}
          dir="ltr"
          required
          type="email"
          maxLength={254}
          disabled={form.busy}
          value={form.values.email}
          onChange={(event) => form.setField('email', event.target.value)}
        />
        <div className="form-row">
          <FormField label={t('role')}>
            <SelectField<Role>
              label={t('role')}
              value={form.values.role}
              options={[
                { value: 'viewer', label: t('viewer') },
                { value: 'admin', label: t('admin') },
              ]}
              onChange={(value) => form.setField('role', value)}
              above
              disabled={form.busy}
            />
          </FormField>
          <FormField label={t('status')}>
            <SelectField<UserStatus>
              label={t('status')}
              value={form.values.status}
              options={[
                { value: 'active', label: t('active') },
                { value: 'inactive', label: t('inactive') },
              ]}
              onChange={(value) => form.setField('status', value)}
              above
              disabled={form.busy}
            />
          </FormField>
        </div>
        <div className="modal-actions">
          <button type="button" className="button secondary" disabled={form.busy} onClick={onClose}>
            {t('cancel')}
          </button>
          <button type="submit" className="button primary" disabled={form.busy}>
            {t(form.busy ? 'loading' : 'save')}
          </button>
        </div>
      </form>
    </Modal>
  );
}
