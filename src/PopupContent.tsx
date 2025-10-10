import { ActionIcon, Button, Card, Center, Divider, Group, List, Loader, ScrollArea, Stack, Text, ThemeIcon } from "@mantine/core";
import { useEffect, } from "react";
//@ts-ignore
import browser from 'webextension-polyfill';
import { ConnectionStatus, usePopupStore } from "./PopupStore";
import { useSettingsStore } from "./SettingsStore";
import SettingsModal from "./SettingsModal";
import { FiMenu, FiTarget } from "react-icons/fi";
import { BackendMsg, runInitLog } from "./background";

const SCALE = 2;
const GR = 1.618;

const w = 10;

const ww = w * SCALE;
const wh = ww * GR;

const iconColors = {
  [ConnectionStatus.LOADING]: 'blue',
  [ConnectionStatus.OFFLINE]: 'red',
  [ConnectionStatus.ONLINE]: 'green',
  [ConnectionStatus.UNAVAILABLE]: 'red',
  [ConnectionStatus.NULL]: 'gray',
}

let didInit = false;
let timer: any = 0;

function ConnectionStatusWidget() {
  const { connectionStatus } = usePopupStore();

  const StatusStateIcon = () => (
    connectionStatus === ConnectionStatus.LOADING 
      ? <Loader size='sm' color='white'/>
      //@ts-ignore
      : <ThemeIcon size='sm' color={iconColors[connectionStatus]}><FiTarget /></ThemeIcon>
    )

  return (
    <Center>
      <StatusStateIcon />
    </Center>
  )
}

function MenuButton() {
  const { openSettings } = useSettingsStore();

  return (
    <ActionIcon variant='transparent' color='white' h={`1rem`} onClick={openSettings}>
      {/* @ts-ignore */}
      <FiMenu />
    </ActionIcon>
  )
}

function StatusBanner() {
  const { setConnectionStatus, connectionStatus, statusMsg } = usePopupStore();
  const { settings: { targetUrl, refresh }} = useSettingsStore();

  const getConnectionStatus = (targetUrl: string) => browser.runtime.sendMessage({ 
    type: BackendMsg.GET_CONNECTION_STATUS, 
    targetUrl
  })

  const getStatus = async () => {
    setConnectionStatus(ConnectionStatus.LOADING, '');

    try {
      const res = await getConnectionStatus(targetUrl) as {ok: boolean, message: string, status: ConnectionStatus};
      setConnectionStatus(res?.status, res?.message ? `: ${res.message}` : '');
    } catch (e: any) {
      setConnectionStatus(ConnectionStatus.UNAVAILABLE, `: ${e?.message ?? 'Unknown error'}`);
    }

    if (timer) clearTimeout(timer);
    timer = window.setTimeout(getStatus, refresh);
  }

  useEffect(() => {
    if (!targetUrl || refresh <= 0) return;

    getStatus();

    return () => { 
      if (timer) clearTimeout(timer); 
    };
  }, [refresh, targetUrl]);

  return (
    <Group 
      preventGrowOverflow={true} 
      style={{ 
        background: "gray" 
      }}
      py='xs'
      px='md'
      bg={"rgb(45 196 237)"}
    >
      <ConnectionStatusWidget />
      <Text 
        size="sm" 
        c="white"
        style={{ 
          flexGrow: "1" 
        }}
      >
        { `${connectionStatus}${statusMsg}` }
      </Text>
      <MenuButton />
    </Group>
  )
}

const handleLogUpdate = (msg: any, sender: any): false => {
  if (msg?.type !== BackendMsg.UPDATE_LOG) return false;
  usePopupStore.getState().appendLog(msg?.entry);
  return false;
};

function PopupContent() {
  const { log, applyingCookies, beginApplyCookies } = usePopupStore();

  const addHandleLogUpdateListener = () => browser.runtime.onMessage.addListener(handleLogUpdate);
  const removeHandleLogUpdateListener = () => browser.runtime.onMessage.removeListener(handleLogUpdate);

  useEffect(() => {
    if (didInit) return;
    addHandleLogUpdateListener();
    didInit = true;
    return () => {
      removeHandleLogUpdateListener();
    }
  }, []);

  return (
    <>
      <SettingsModal />
      <Stack
        p={0}
        m={0}
        gap={0}
        w={`${ww}rem`} 
        h={`${wh}rem`}
      >
        <StatusBanner />
        <Stack 
          justify="flex-end" 
          // p='1rem' 
          gap={0}
          bg={"rgb(37, 50, 74)"}
          style={{ 
            flexGrow: 1 
          }}
        >
          <Card
            withBorder
            shadow="sm"
            m='xs'
            style={{ 
              flexGrow: 1 
            }}
            py={0}
            px='xs'
          >
            <ScrollArea.Autosize>
              <List 
                pl={0}
                styles={{
                  itemLabel: {
                    width: '100%',
                  },
                  itemWrapper: {
                    width: '100%',
                  }
                }}
              >
                { log.map((each, idx) => (
                  <List.Item 
                  key={idx}
                  >
                    <Divider 
                      my={0} 
                      labelPosition='center' 
                      label={each.split(' ').shift()}
                      />
                    <Text 
                      size="xs" 
                      fs="italic"
                    >
                      {each.split(' ').slice(1).join(' ')}
                    </Text>
                  </List.Item>
                ))}
              </List>
            </ScrollArea.Autosize>
          </Card>
          <Center
            pb='xs'
            >
            <Button 
              loading={applyingCookies} 
              onClick={beginApplyCookies}
              color={"rgb(45 196 237)"}
              >
              Apply Cookies
            </Button>
          </Center>
        </Stack>
      </Stack>
    </>
  );
}

export default PopupContent;
