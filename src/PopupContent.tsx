import { ActionIcon, Button, Center, Group, List, Loader, Modal, ScrollArea, Stack, Text, ThemeIcon } from "@mantine/core";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
//@ts-ignore
import browser from 'webextension-polyfill';
import { ConnectionStatus, usePopupStore } from "./PopupStore";
import { isSettings, SettingsForm, useSettingsStore } from "./SettingsStore";
import SettingsModal from "./SettingsModal";
import styled from "styled-components";
import { FiMenu, FiTarget } from "react-icons/fi";
import { BackendMsg } from "./background";

const scale = 2;
const ww = 10 * scale;
const wh = 16.18 * scale;

const StatusBannerContainer = styled(Group)`
  background: grey;
`

const StatusText = styled(Text)`
  flex-grow: 1;
  font-size: extra-small;
`

const iconColors = {
  [ConnectionStatus.LOADING]: 'blue',
  [ConnectionStatus.OFFLINE]: 'red',
  [ConnectionStatus.ONLINE]: 'green',
  [ConnectionStatus.UNAVAILABLE]: 'red',
  [ConnectionStatus.NULL]: 'gray',
}

function ConnectionStatusWidget() {
  const p = usePopupStore();

  const StatusStateIcon = () => (
    p.connectionStatus === ConnectionStatus.LOADING 
      ? <Loader size='sm'/>
      //@ts-ignore
      : <ThemeIcon size='sm' color={iconColors[p.connectionStatus]}><FiTarget /></ThemeIcon>
    )

  return (
    <Center>
      <StatusStateIcon />
    </Center>
  )
}

function MenuButton() {
  const s = useSettingsStore();

  return (
    <ActionIcon variant="filled" h={`1rem`} onClick={s.toggleModal}>
      {/* @ts-ignore */}
      <FiMenu />
    </ActionIcon>
  )
}

function StatusBanner() {
  const p = usePopupStore();
  const s = useSettingsStore();
  const timer = useRef<number | null>(0);

  const handleConnectionStatusResponse = (res: any) => {
    p.setConnectionStatus(res?.status);
    p.setStatusMsg(res?.message ?? '');
  }

  const handleConnectionStatusError = (e: Error) => {
    p.setConnectionStatus(ConnectionStatus.UNAVAILABLE);
    p.setStatusMsg(`: ${e?.message ?? 'Unknown error'}`);
  }

  const handleConnectionStatusFinally = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = window.setTimeout(getStatus, s.settings.refresh);
  }

  const getConnectionStatus = () => browser.runtime.sendMessage({ 
    type: BackendMsg.GET_CONNECTION_STATUS, 
    url: s.settings.targetUrl
  }).then(handleConnectionStatusResponse)
    .catch(handleConnectionStatusError)
    .finally(handleConnectionStatusFinally);

  async function getStatus() {
    p.setConnectionStatus(ConnectionStatus.LOADING);
    getConnectionStatus();
  };

  useEffect(() => {
    getStatus();
    return () => { 
      if (timer.current) clearTimeout(timer.current); 
    };
  }, [s.settings]);

  return (
    <StatusBannerContainer p='1rem'>
      <ConnectionStatusWidget />
      <StatusText>
        {`${p.connectionStatus}${p.statusMsg}`}
      </StatusText>
      <MenuButton />
    </StatusBannerContainer>
  )
}

const LogWindow = styled(ScrollArea.Autosize)`
  flex-grow: 1;
`

const LogList = styled(List)`
  padding-left: 0;
`

const LogItem = styled(List.Item)`
  font-style: italic;
`

function PopupContent() {
  const p = usePopupStore();
  const s = useSettingsStore();

  const handleSignalApplyCookiesResponse = () => { 
    p.setApplyingCookies(false); 
  };

  const signalApplyCookies = () => browser.runtime.sendMessage({ 
    type: BackendMsg.APPLY_COOKIES,
    settings: s.settings
  }).then(handleSignalApplyCookiesResponse);

  const handleApplyCookies = () => {
    p.clearLog();
    p.setApplyingCookies(true);
    signalApplyCookies();
  };

  // do not expect this to send a response back, does not need to be tracked for asyncronous update.
  const handleLogUpdate = (msg: any, sender: any): false => {
    if (msg?.type !== BackendMsg.UPDATE_LOG) return false;
    p.appendLog(msg?.entry);
    return false;
  };

  const addHandleLogUpdateListener = () => browser.runtime.onMessage.addListener(handleLogUpdate);
  const removeHandleLogUpdateListener = () => browser.runtime.onMessage.removeListener(handleLogUpdate);
  const loadStateFromStore = () => browser.storage.local.get(null).then((values) => s.setSettingsForm(values as SettingsForm));  

  useEffect(() => {
    p.appendLog('Initializing...');
    loadStateFromStore().then(() => {
      p.appendLog('Done.')
    })
    addHandleLogUpdateListener();

    return () => {
      removeHandleLogUpdateListener();
    }
  }, [])

  return (
    <>
      <SettingsModal />
      <StatusBanner />
      <Stack justify="flex-end" p='1rem' w={`${ww}rem`} h={`${wh}rem`}>
        <LogWindow>
          <LogList>
            { p.log.map((each, idx) => (
              <LogItem key={idx}>{each}</LogItem>
            ))}
          </LogList>
        </LogWindow>
        <Center>
          <Button loading={p.applyingCookies} onClick={handleApplyCookies}>
            Apply Cookies
          </Button>
        </Center>
      </Stack>
    </>
  );
}

export default PopupContent;
