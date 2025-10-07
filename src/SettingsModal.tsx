import { Button, Center, Modal, NumberInput, PasswordInput, Select, Stack, TagsInput, TextInput } from "@mantine/core";
import { ApplyMethod, SettingsForm, useSettingsStore } from "./SettingsStore";
import { useForm } from "@mantine/form";
import isUrlHttp from "is-url-http";
import browser from "webextension-polyfill";
import { useEffect } from "react";

function SettingsModal() {
  const s = useSettingsStore();
 
  const form = useForm<typeof s.settings>({
    mode: 'uncontrolled',
    initialValues: s.settings,
    validate: {
      targetUrl: (v) => (isUrlHttp(v) ? null : 'Invalid URL'),
    },
  });

  useEffect(() => {
    form.setValues(s.settings);
  }, [s.settings]);

  const saveToLocalStorage = (v: SettingsForm) => browser.storage.local.set(v);

  return (
    <Modal opened={s.opened} onClose={s.toggleModal} title="Settings">
      <Stack>
        <form onSubmit={form.onSubmit((values) => {
          s.setSettingsForm(values);
          saveToLocalStorage(values);
          s.toggleModal();
        })} >
          <Stack>
            <TextInput 
              label="Live environment URL" 
              placeholder="e.g. 'https://mcube00.tcgdigital.com'"
              key={form.key('targetUrl')}
              {...form.getInputProps('targetUrl')}
            />
            <TextInput 
              label="Username"
              placeholder="e.g. 'admin'"
              key={form.key('auth.username')}
              {...form.getInputProps('auth.username')}
            />
            <PasswordInput
              label="Password"
              placeholder="e.g. 'somePassword1'"
              key={form.key('auth.password')}
              {...form.getInputProps('auth.password')}
            />
            <TagsInput 
              label= "Cookie names"
              placeholder="Press enter to add cookie key"
              key={form.key('cookieKeys')}
              {...form.getInputProps('cookieKeys')}
            />
            <Select 
              label="Cookie application method"
              data={[
                { label: 'Current Tab', value: ApplyMethod.TAB },
                { label: 'Fixed URL', value: ApplyMethod.URL, disabled: true }
              ]}
              allowDeselect={false}
              key={form.key('applyMethod')}
              {...form.getInputProps('applyMethod')}
            />
            <NumberInput
              label= "Refresh (ms)"
              placeholder="e.g. '3000' <-- 3s"
              key={form.key('refresh')}
              {...form.getInputProps('refresh')}
            />
          </Stack>
          <Center p="lg">
            <Button type="submit">
              Save
            </Button>
          </Center>
        </form>
      </Stack>
    </Modal>
  );
}

export default SettingsModal;