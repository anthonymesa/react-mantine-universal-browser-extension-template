import { Button, Stack, Text } from "@mantine/core";
import { useState } from "react";
//@ts-ignore
import browser from 'webextension-polyfill';
import { usePopupStore } from "./PopupStore";

const scale = 2;
const ww = 10 * scale;
const wh = 16.18 * scale;

function PopupContent() {
  const {
    count,
    incCount
  } = usePopupStore();

  const handleSubmit = () => {
    browser.runtime.sendMessage({ type: 'SUBMIT'}).then((res: any) => {
      if (res?.ok) incCount();
    })
  };

  return (
    <Stack p='1rem' w={`${ww}rem`} h={`${wh}rem`}>
      <Text>
        {`test ${count}`}
      </Text>
      <Button onClick={handleSubmit}>
        Click
      </Button>
    </Stack>
  );
}

export default PopupContent;
