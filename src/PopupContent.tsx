import { ActionIcon, Box, Button, Card, Center, Container, Divider, Group, List, Loader, Modal, ScrollArea, Stack, Text, ThemeIcon } from "@mantine/core";
import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
//@ts-ignore
import browser from 'webextension-polyfill';
import { ConnectionStatus, usePopupStore } from "./PopupStore";
import { defaultSettingsForm, isSettings, SettingsForm, useSettingsStore } from "./SettingsStore";
import SettingsModal from "./SettingsModal";
import styled from "styled-components";
import { FiMenu, FiTarget } from "react-icons/fi";
import { BackendMsg } from "./background";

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

function ConnectionStatusWidget() {
  const p = usePopupStore();

  const StatusStateIcon = () => (
    p.connectionStatus === ConnectionStatus.LOADING 
      ? <Loader size='sm' color='white'/>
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
    <ActionIcon variant='transparent' color='white' h={`1rem`} onClick={s.toggleModal}>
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
    p.setConnectionStatus(res?.status, res?.message ? `: ${res.message}` : '');
  }

  const handleConnectionStatusError = (e: Error) => {
    p.setConnectionStatus(ConnectionStatus.UNAVAILABLE, `: ${e?.message ?? 'Unknown error'}`);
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
    p.setConnectionStatus(ConnectionStatus.LOADING, '');
    getConnectionStatus();
  };

  useEffect(() => {
    if (s.settings.targetUrl) getStatus();
    return () => { 
      if (timer.current) clearTimeout(timer.current); 
    };
  }, [s.settings]);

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
        { `${p.connectionStatus}${p.statusMsg}` }
      </Text>
      <MenuButton />
    </Group>
  )
}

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
  const loadStateFromStore = () => browser.storage.local.get(null).then((values) => {
    if (!isSettings(values)) {
      p.appendLog('New store. Initializing...');
      s.setSettingsForm(defaultSettingsForm);
      return;
    }
    s.setSettingsForm(values as SettingsForm)
  });  

  useEffect(() => {
    p.appendLog('Loading...')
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
                { p.log.map((each, idx) => (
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
              loading={p.applyingCookies} 
              onClick={handleApplyCookies}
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
