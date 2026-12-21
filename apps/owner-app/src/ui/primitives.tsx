import {ownerDesign as o,ownerButtonPalette} from './owner-design';
import { useId, useState, type PropsWithChildren, type ReactNode } from "react";
import {
  ActivityIndicator,
  Platform,
  Modal,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
  useWindowDimensions,
  type TextInputProps,
} from "react-native";
import Head from 'expo-router/head';
import {designTokens as d} from './owner-theme';
import { uiTokens } from "./tokens";

export {OwnerScaffold as Screen} from './OwnerLayout';

export function Button({label,accessibilityLabel,onPress,disabled=false,variant='primary',size='medium',loading=false}:{label:string;accessibilityLabel?:string;onPress():void;disabled?:boolean;variant?:'primary'|'secondary'|'tertiary'|'ghost'|'destructive';size?:'small'|'medium'|'large';loading?:boolean}){
 const [focused,setFocused]=useState(false),{width}=useWindowDimensions();
 const desktop=width>=d.layout.desktop,locked=disabled||loading,quiet=variant==='ghost'||variant==='tertiary',destructive=variant==='destructive',outlined=variant==='secondary'||destructive;
 const palette=ownerButtonPalette(variant,locked);
 const height=desktop?o.control[size]:Math.max(o.control.medium,o.control[size]);
 return <Pressable accessibilityRole="button" accessibilityLabel={accessibilityLabel??label} accessibilityState={{disabled:locked,busy:loading}} disabled={locked} onPress={onPress} onFocus={()=>setFocused(true)} onBlur={()=>setFocused(false)} style={({pressed})=>({alignSelf:desktop?'flex-start':'stretch',maxWidth:'100%',opacity:pressed?.85:1,minHeight:height,minWidth:height,justifyContent:'center',paddingHorizontal:size==='small'?d.space.control:d.space.component,paddingVertical:size==='small'?d.space.micro:d.space.tight,borderWidth:1,borderColor:focused?d.color.focus:outlined?(destructive?d.color.error:d.color.border):'transparent',borderRadius:d.radius.control,backgroundColor:palette.background,...(Platform.OS==='web'&&!locked&&!quiet?{boxShadow:variant==='primary'?'0 4px 10px #08487820':'0 2px 7px #08487808'}:{})})}>
  <View style={{flexDirection:'row',alignItems:'center',justifyContent:'center',gap:d.space.tight}}>{loading?<ActivityIndicator size="small" color={palette.spinner}/>:null}<Text style={{fontSize:d.type.label.size,lineHeight:d.type.label.line,fontWeight:d.type.label.weight,textAlign:'center',color:palette.foreground}}>{label}</Text></View>
 </Pressable>;
}
export function Field({
  label,
  error,
  ...props
}: TextInputProps & { label: string; error?: string }) {
  const fieldId=useId();const {width}=useWindowDimensions();
  return (
    <View style={{ gap: uiTokens.spacing.xs }}>
      <Text nativeID={`${fieldId}-label`} style={{fontSize:d.type.label.size,lineHeight:d.type.label.line,color:d.color.ink}}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        nativeID={fieldId}
        accessibilityHint={error}
        {...(Platform.OS==='web'?{'aria-describedby':error?`${fieldId}-error`:undefined,'aria-invalid':Boolean(error)}:{})}
        {...props}
        style={{
          borderWidth: 1,
          borderColor: error ? uiTokens.color.critical : uiTokens.color.border,
          borderRadius: uiTokens.radius.control,
          paddingHorizontal:d.space.control,paddingVertical:d.space.tight,
          minHeight:width>=d.layout.desktop?o.control.medium:o.control.large, fontSize:d.type.body.size,lineHeight:d.type.body.line, color: uiTokens.color.ink, backgroundColor:props.editable===false?d.color.canvas:d.color.surface,
        }}
      />
      {error ? <Text nativeID={`${fieldId}-error`} accessibilityRole="alert" style={{color:d.color.error}}>{error}</Text> : null}
    </View>
  );
}
export function Card({
  children,
  accessibilityLabel,
  selected = false,
  disabled = false,
  onPress,
  expanded,
  pressed,
  compact = false,
  row = false,
  role = "radio",
}: PropsWithChildren<{
  accessibilityLabel?:string;
  selected?: boolean;
  disabled?: boolean;
  onPress?: () => void;
  expanded?: boolean;
  pressed?: boolean;
  compact?: boolean;
  row?: boolean;
  role?: "radio" | "button";
}>) {
  const [focused, setFocused] = useState(false);
  const body = (
    <View
      style={{
        padding:compact?d.space.control:d.space.component,
        gap: uiTokens.spacing.sm,
        backgroundColor: selected ? uiTokens.color.soft : disabled ? d.color.canvas : d.color.surface,
        opacity: 1,
        borderWidth: 1,
        borderColor: focused ? d.color.focus : selected
          ? uiTokens.color.primary
          : uiTokens.color.subtleBorder,
        borderRadius: row ? 0 : uiTokens.radius.card,
        ...(row?{borderTopWidth:0,borderLeftWidth:0,borderRightWidth:0,borderBottomColor:d.color.border}:{}),
      }}
    >
      {children}
    </View>
  );
  return onPress ? (
    <Pressable
      {...(Platform.OS==='web'&&role==='radio'?{onKeyDown:(event:{key:string;preventDefault():void})=>{if(event.key===' '||event.key==='Enter'){event.preventDefault();if(!disabled)onPress();}}}:{})}
      accessibilityRole={role}
      aria-expanded={expanded}
      aria-pressed={pressed}
        accessibilityLabel={accessibilityLabel}
      accessibilityState={{...(role==='radio'?{checked:selected}:{}),...(expanded===undefined?{}:{expanded}),...(Platform.OS!=='web'&&pressed!==undefined?{selected:pressed}:{}),disabled}}
      aria-checked={role==='radio'?selected:undefined}
      disabled={disabled}
      onPress={onPress}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
    >
      {body}
    </Pressable>
  ) : (
    body
  );
}
export function StatusBadge({ label, tone = 'neutral' }: { label: string; tone?: 'info' | 'success' | 'warning' | 'danger' | 'neutral' }) {
  const colors={info:[d.color.infoSurface,d.color.info],success:[d.color.successSurface,d.color.success],warning:[d.color.warningSurface,d.color.warning],danger:[d.color.errorSurface,d.color.error],neutral:[d.color.degradedSurface,d.color.degraded]};
  return <Text accessibilityRole="text" style={{ alignSelf: "flex-start", backgroundColor: colors[tone][0], color: colors[tone][1], borderRadius: 7, paddingHorizontal: 8, paddingVertical: 5, fontSize:d.type.caption.size, fontWeight: "600" }}>{label}</Text>;
}
export function Header({ title }: { title: string }) {
  return (
    <Text accessibilityRole="header" style={{...uiTokens.typography.heading,color:uiTokens.color.ink,letterSpacing:-0.4}}>
      {title}
    </Text>
  );
}
export function ListRow({
  title,
  subtitle,
  selected = false,
  onPress,
}: {
  title: string;
  subtitle?: string;
  selected?: boolean;
  onPress(): void;
}) {
  return (
    <Card row compact selected={selected} onPress={onPress}>
      <Text style={{ fontWeight: "600" }}>{title}</Text>
      {subtitle ? <Text>{subtitle}</Text> : null}
    </Card>
  );
}
export function NotificationBadge({ count }: { count: number }) {
  const bounded = Math.max(0, Math.min(99, Math.trunc(count)));
  return (
    <Text accessibilityLabel={`${bounded} непрочитанных уведомлений`}>
      {bounded > 0 ? bounded : ""}
    </Text>
  );
}
export function StateMessage({
  kind,
  title,
  action,
}: {
  kind: "loading" | "empty" | "error" | "submitting" | "conflict" | "forbidden";
  title: string;
  action?: ReactNode;
}) {
  return (
    <View
      accessibilityRole={
        kind === "error" || kind === "conflict" || kind === "forbidden"
          ? "alert"
          : undefined
      }
      style={{ gap: uiTokens.spacing.sm, padding: 16, borderRadius: 12, backgroundColor: kind === "error" || kind === "conflict" || kind === "forbidden" ? d.color.errorSurface : d.color.canvas }}
    >
      {kind === "loading" || kind === "submitting" ? (
        <View style={{ gap: 10 }}><ActivityIndicator accessibilityLabel={title} /><View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" aria-hidden style={{ gap: 8 }}>{["86%", "64%", "74%"].map(width => <View key={width} style={{ width: width as `${number}%`, height: 12, borderRadius: 6, backgroundColor: d.color.border }} />)}</View></View>
      ) : null}
      <Text>{title}</Text>
      {action}
    </View>
  );
}
export { Modal };
