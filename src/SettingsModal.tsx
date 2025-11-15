import { Button, Center, Modal, NumberInput, PasswordInput, ScrollArea, Select, Stack, TagsInput, TextInput } from "@mantine/core";
import { ApplyMethod, AuthMethod, useSettingsStore } from "./SettingsStore";
import { useForm } from "@mantine/form";
import isUrlHttp from "is-url-http";
import { useEffect, useState } from "react";

const scrollWidth = '0.25rem'
const stackPadding = 'md'
const innerShadow = '0px 0px 0.5rem -0.25rem gray'

function SettingsModal() {
  const { settings, opened, cancelSettings, saveSettings } = useSettingsStore();

  const [ shadow, setShadow ] = useState({ top: '', bottom: innerShadow})

  const form = useForm<typeof settings>({
    mode: 'uncontrolled',
    initialValues: settings,
    validate: {
      targetUrl: (v) => (
        !/(http|https)/.test(v)
          ? 'HTTP protocol required'
          : isUrlHttp(v) ? null : 'Invalid URL'
      ),
      refresh: (v) => (
        v < 0 
          ? 'Positive value required. 0 disables refresh.'
          : v > 360000
            ? 'Max value is 360000.'
            : null
      )
    },
  });
  
  // keeps form in synch with settings
  useEffect(() => {
    form.setValues(settings);
  }, [settings])

  return (
    <Modal 
      opened={opened} 
      onClose={cancelSettings} 
      title="Settings"
      fullScreen
      styles={{
        body: {
          padding: 0
        },
        header: {
          boxShadow: shadow.top,
        }
      }}
    >
        <form 
          onSubmit={form.onSubmit((values) => {
            saveSettings(values);
          })}
        >
          <Stack 
            gap={0}
            h='calc(calc(var(--modal-size) + 1rem) + 1px)'
          >
            <ScrollArea
              flex={1}
              scrollbarSize={scrollWidth}
              styles={{
                scrollbar: {
                  right: `calc(calc(var(--mantine-spacing-${stackPadding}) / 2) - calc(${scrollWidth} / 2))`
                }
              }}
              onScrollPositionChange={() => setShadow({top: innerShadow, bottom: innerShadow})}
              onTopReached={() => setShadow({top: '', bottom: innerShadow})}
              onBottomReached={() => setShadow({top: innerShadow, bottom: ''})}
            >
              <Stack
                gap='xs'
                pb={stackPadding}
                px={stackPadding}
              >
                <Select 
                  label="Authentication Method"
                  data={[
                    { label: 'Form login', value: AuthMethod.FORM, disabled: true },
                    { label: 'Fetch (POST)', value: AuthMethod.FETCH }
                  ]}
                  allowDeselect={false}
                  key={form.key('authMethod')}
                  {...form.getInputProps('authMethod')}
                />
                <TextInput 
                  label="Live environment URL" 
                  placeholder="e.g. 'https://tcgdigital.com'"
                  key={form.key('targetUrl')}
                  {...form.getInputProps('targetUrl')}
                />
                {authMethod === AuthMethod.FORM && (
                  <>
                    <TextInput 
                      label="Username DOM Selector"
                      placeholder="e.g. #username"
                      key={form.key('auth.uSelector')}
                      {...form.getInputProps('auth.uSelector')}
                    />
                    <TextInput 
                      label="Password DOM Selector" 
                      placeholder="e.g. #password"
                      key={form.key('auth.pSelector')}
                      {...form.getInputProps('auth.pSelector')}
                    />
                    <TextInput 
                      label="Submit DOM Selector" 
                      placeholder="e.g. #submit"
                      key={form.key('auth.sSelector')}
                      {...form.getInputProps('auth.sSelector')}
                    />
                    <TextInput 
                      label="Username"
                      placeholder="e.g. 'admin'"
                      key={form.key('auth.username')}
                      {...form.getInputProps('auth.username')}
                    />
                    <PasswordInput
                      label="Password"
                      placeholder=""
                      key={form.key('auth.password')}
                      {...form.getInputProps('auth.password')}
                    />
                  </>
                )}

                {authMethod === AuthMethod.FETCH && (
                  <>
                    
                  </>
                )}
                <TagsInput 
                  label= "Cookie Keys (press enter to add key)"
                  placeholder=""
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
                  allowNegative={false}
                  max={360001}
                  placeholder="e.g. '3000' <-- 3s"
                  key={form.key('refresh')}
                  {...form.getInputProps('refresh')}
                />
              </Stack>
            </ScrollArea>
            <Center
              py='xs'
              style={{
                boxShadow: shadow.bottom,
                zIndex: 1 // so drop shadows show above dropdown boxes in scroll area
              }}
            >
              <Button 
                type="submit"
              >
                Save
              </Button>
            </Center>
          </Stack>
        </form>
    </Modal>
  );
}

export default SettingsModal;
