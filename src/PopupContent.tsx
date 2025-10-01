import { Button, Stack, Text } from "@mantine/core";

const scale = 2;
const ww = 10 * scale;
const wh = 16.18 * scale;

function PopupContent() {
  return (
    <Stack p='1rem' w={`${ww}rem`} h={`${wh}rem`}>
      <Text>
        test
      </Text>
      <Button>
        Click
      </Button>
    </Stack>
  );
}

export default PopupContent;
