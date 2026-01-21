import { Button, Loader, LoadingOverlay, Stack, Text } from "@mantine/core";
import { useEffect, useState, } from "react";
//@ts-ignore
import browser from 'webextension-polyfill';

function PopupContent() {
  const [ local, setLocal ] = useState({
    working: false
  });

  const onClick = () => {
    setLocal({ ...local, working: true})
    setTimeout(() => {
      setLocal({ ...local, working: false})
    }, 1000)
  }

  const onClick1 = () => {
    auth54
    onClick()
  }

  const onClick2 = () => {
    onClick()
  }

  const onClick3 = () => {
    onClick()
  }

  const onClick4 = () => {
    onClick()
  }

  return (
     <Stack p={'md'} w={'20rem'}>
      <LoadingOverlay visible={local.working} />
      <Text>Mcube IS 5.4</Text>
      <Button onClick={onClick1}>Visit</Button>
      <Button onClick={onClick2}>Authorize</Button>
      <Text>LVA 5.4</Text>
      <Button onClick={onClick3}>Visit</Button>
      <Button onClick={onClick4}>Authorize</Button>
     </Stack>
  );
}

export default PopupContent;
