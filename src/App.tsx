import { Button, Group, Text } from '@mantine/core';
import { IconRefresh } from '@tabler/icons-react';
import { useStore } from './store';
import WebApp from './web/WebApp';
import PhoneApp from './phone/PhoneApp';

export default function App() {
  const reset = useStore((s) => s.reset);
  return (
    <div className="proto">
      <header className="proto-bar">
        <Text fw={600} c="white" size="sm">
          Review yesterday
        </Text>
        <Text size="sm" c="dimmed">
          Prototype · fake data · it is Tue 15 Dec, 09:12 for a freelancer on day two
        </Text>
        <Group ml="auto" gap="xs">
          <Button size="compact-sm" variant="subtle" color="gray" leftSection={<IconRefresh size={14} />} onClick={reset}>
            Reset scenario
          </Button>
        </Group>
      </header>
      <div className="proto-stage">
        <section className="device" style={{ flex: 1, minWidth: 0 }}>
          <div className="device-label">Laptop · web</div>
          <div className="browser">
            <WebApp />
          </div>
        </section>
        <section className="device" style={{ width: 390, flexShrink: 0 }}>
          <div className="device-label">Phone</div>
          <div className="phone-frame">
            <PhoneApp />
          </div>
        </section>
      </div>
    </div>
  );
}
