# UI Design System

This design system matches the exact styling from front.html.

## Design Tokens

### Colors
- **Background**: `slate-950` (`#020617`)
- **Card Background**: `slate-900/50` with `backdrop-blur-md`
- **Borders**: `slate-800`
- **Primary**: `blue-600` / `blue-500`
- **Success**: `emerald-500` / `emerald-400`
- **Danger**: `rose-500` / `rose-400`
- **Warning**: `amber-600` / `amber-500`
- **Text Primary**: `slate-200`
- **Text Secondary**: `slate-300`
- **Text Muted**: `slate-500`

### Typography
- **Font Family**: Inter (sans-serif) for body text
- **Mono Font**: JetBrains Mono for code/numbers
- **Sizes**: 
  - `text-[9px]` - Micro labels
  - `text-[10px]` - Small labels (uppercase tracking-widest)
  - `text-xs` (12px) - Small text
  - `text-sm` (14px) - Body text
  - `text-base` (16px) - Default
  - `text-lg` (18px) - Headings
  - `text-xl` (20px) - Large headings
  - `text-2xl` (24px) - Page titles
- **Weights**: 400 (normal), 600 (semibold), 700 (bold), 900 (black)

### Spacing
- **Small**: `space-x-2` / `space-y-2` (0.5rem / 8px)
- **Medium**: `space-x-3` / `space-y-3` (0.75rem / 12px)
- **Default**: `space-x-4` / `space-y-4` (1rem / 16px)
- **Large**: `space-x-6` / `space-y-6` (1.5rem / 24px)
- **Padding**: `p-5` (1.25rem), `px-4 py-3`, `px-5 py-2.5`

### Border Radius
- **Small**: `rounded-lg` (8px)
- **Default**: `rounded-xl` (12px)
- **Large**: `rounded-2xl` (16px)
- **Extra Large**: `rounded-3xl` (24px)

### Shadows
- **Default**: `shadow-lg`
- **Large**: `shadow-xl`
- **Colored**: `shadow-blue-900/20`, `shadow-blue-500/20`

### Effects
- **Backdrop Blur**: `backdrop-blur-md` (12px)
- **Transitions**: `transition-all`
- **Hover Scale**: `active:scale-[0.98]`
- **Animations**: `animate-pulse`, `animate-spin`

## Component Usage

### Button
\`\`\`tsx
import { Button } from '@/components/ui';

<Button variant="primary" size="md">Click Me</Button>
<Button variant="secondary">Secondary</Button>
<Button variant="danger">Delete</Button>
<Button loading>Loading...</Button>
\`\`\`

### Card
\`\`\`tsx
import { Card } from '@/components/ui';

<Card title="Title" subtitle="Subtitle">
  Content here
</Card>
\`\`\`

### Input & Select
\`\`\`tsx
import { Input, Select } from '@/components/ui';

<Input label="Label" placeholder="Enter value..." />
<Select 
  label="Select Option" 
  options={[
    { value: '1', label: 'Option 1' },
    { value: '2', label: 'Option 2' }
  ]} 
/>
\`\`\`

### Modal
\`\`\`tsx
import { Modal } from '@/components/ui';

<Modal isOpen={true} onClose={() => {}} title="Modal Title">
  Modal content
</Modal>
\`\`\`

### Badge
\`\`\`tsx
import { Badge } from '@/components/ui';

<Badge variant="success">Running</Badge>
<Badge variant="danger">Error</Badge>
<Badge variant="warning">Warning</Badge>
\`\`\`

### StatCard
\`\`\`tsx
import { StatCard } from '@/components/ui';

<StatCard 
  icon={<TrendingUpIcon />}
  label="Total Profit"
  value="+$12,450"
  change="+8.4%"
  changeType="positive"
/>
\`\`\`

### Toggle
\`\`\`tsx
import { Toggle } from '@/components/ui';

<Toggle 
  options={['Dry Run', 'Live']} 
  value="Dry Run"
  onChange={(val) => console.log(val)} 
/>
\`\`\`

### Typography
\`\`\`tsx
import { Heading, Text, Label } from '@/components/ui';

<Heading level={1}>Page Title</Heading>
<Text size="sm" color="muted">Description text</Text>
<Label>Field Label</Label>
\`\`\`

### Layout
\`\`\`tsx
import { Container, Section, Grid } from '@/components/ui';

<Container maxWidth="xl">
  <Section spacing="lg">
    <Grid cols={3} gap="md">
      {/* Grid items */}
    </Grid>
  </Section>
</Container>
\`\`\`

### ListItem & StatusIndicator
\`\`\`tsx
import { ListItem, StatusIndicator } from '@/components/ui';

<ListItem onClick={() => {}}>
  <span>Item content</span>
</ListItem>

<StatusIndicator 
  status="online" 
  label="Binance" 
  sublabel="Live v3" 
/>
\`\`\`

## Design Principles

1. **Consistent Spacing**: Use predefined spacing values (2, 3, 4, 6)
2. **Border Radius**: Always use rounded-2xl for cards and containers
3. **Backdrop Blur**: Apply backdrop-blur-md to floating elements
4. **Hover States**: Include subtle hover effects on interactive elements
5. **Font Mono**: Use for all numeric values and code
6. **Uppercase Labels**: Small labels should be uppercase with tracking-widest
7. **Shadow Effects**: Use colored shadows for primary actions (shadow-blue-900/20)
8. **Active States**: Apply scale-[0.98] on button click
9. **Transitions**: Always use transition-all for smooth effects
10. **Border Colors**: Default to border-slate-800, hover to border-slate-700/50
