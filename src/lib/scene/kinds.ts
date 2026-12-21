import type { ComponentType } from 'react';
import { ApiGateway } from '../elements/ApiGateway';
import { AuthService } from '../elements/AuthService';
import { Block } from '../elements/Block';
import { Browser } from '../elements/Browser';
import { Cache } from '../elements/Cache';
import { Cdn } from '../elements/Cdn';
import { Clock } from '../elements/Clock';
import { Cloud } from '../elements/Cloud';
import { Database } from '../elements/Database';
import { Decision } from '../elements/Decision';
import { Dns } from '../elements/Dns';
import { Document } from '../elements/Document';
import { DocumentStore } from '../elements/DocumentStore';
import type { ElementProps } from '../elements/ElementFrame';
import { ExternalService } from '../elements/ExternalService';
import { Laptop } from '../elements/Laptop';
import { LoadBalancer } from '../elements/LoadBalancer';
import { Lock } from '../elements/Lock';
import { Message } from '../elements/Message';
import { MobilePhone } from '../elements/MobilePhone';
import { Money } from '../elements/Money';
import { ObjectStorage } from '../elements/ObjectStorage';
import { OfficeBuilding } from '../elements/OfficeBuilding';
import { Packet } from '../elements/Packet';
import { PeopleGroup, Person } from '../elements/Person';
import { Process } from '../elements/Process';
import { Queue } from '../elements/Queue';
import { Server } from '../elements/Server';
import { Service } from '../elements/Service';
import type { ElementShape } from '../elements/shape';
import { Terminator } from '../elements/Terminator';
import { Topic } from '../elements/Topic';
import { Worker } from '../elements/Worker';
import { ServerlessFunction } from '../elements/ServerlessFunction';
import { Container } from '../elements/Container';
import { Scheduler } from '../elements/Scheduler';
import { ServerRack } from '../elements/ServerRack';
import { SearchIndex } from '../elements/SearchIndex';
import { DataWarehouse } from '../elements/DataWarehouse';
import { FileStorage } from '../elements/FileStorage';
import { VectorStore } from '../elements/VectorStore';
import { Router } from '../elements/Router';
import { ReverseProxy } from '../elements/ReverseProxy';
import { RateLimiter } from '../elements/RateLimiter';
import { VpnTunnel } from '../elements/VpnTunnel';
import { EventStream } from '../elements/EventStream';
import { Webhook } from '../elements/Webhook';
import { WorkflowEngine } from '../elements/WorkflowEngine';
import { DataPipeline } from '../elements/DataPipeline';
import { NotificationService } from '../elements/NotificationService';
import { Dashboard } from '../elements/Dashboard';
import { LogStore } from '../elements/LogStore';
import { Alert } from '../elements/Alert';
import { ConfigStore } from '../elements/ConfigStore';
import { ServiceRegistry } from '../elements/ServiceRegistry';
import { Coordinator } from '../elements/Coordinator';
import { AiModel } from '../elements/AiModel';
import { AiAgent } from '../elements/AiAgent';
import { AnalyticsEngine } from '../elements/AnalyticsEngine';
import { Firewall } from '../elements/Firewall';
import { Key } from '../elements/Key';
import { Shield } from '../elements/Shield';
import { SecretsVault } from '../elements/SecretsVault';
import { Certificate } from '../elements/Certificate';
import { SaasApp } from '../elements/SaasApp';
import { PaymentProvider } from '../elements/PaymentProvider';
import { IdentityProvider } from '../elements/IdentityProvider';
import { Reply } from '../elements/Reply';
import { EventPulse } from '../elements/EventPulse';
import { Token } from '../elements/Token';
import { ErrorPacket } from '../elements/ErrorPacket';
import { Operator } from '../elements/Operator';
import { Bot } from '../elements/Bot';
import { Attacker } from '../elements/Attacker';
import { DataCentre } from '../elements/DataCentre';
import { Store } from '../elements/Store';
import { Bank } from '../elements/Bank';
import { Warehouse } from '../elements/Warehouse';
import { Home } from '../elements/Home';
import { Globe } from '../elements/Globe';
import { LocationPin } from '../elements/LocationPin';
import { IotDevice } from '../elements/IotDevice';
import { PaymentTerminal } from '../elements/PaymentTerminal';
import { InputOutput } from '../elements/InputOutput';
import { Subprocess } from '../elements/Subprocess';
import { ManualStep } from '../elements/ManualStep';
import { Split, Merge } from '../elements/Split';
import { Wait } from '../elements/Wait';
import { Gear } from '../elements/Gear';
import { CreditCard } from '../elements/CreditCard';
import { Chart } from '../elements/Chart';
import { ShoppingCart } from '../elements/ShoppingCart';
import { Parcel } from '../elements/Parcel';
import { Chat } from '../elements/Chat';
import { Folder } from '../elements/Folder';
import { Media } from '../elements/Media';
import { Search } from '../elements/Search';
import { Warning } from '../elements/Warning';

type ElementComponent = ComponentType<ElementProps> & { shape: ElementShape };

/**
 * Every element a scene can name, under its catalogue id
 * (`src/catalogue/elements.ts`). A scene is data, so it names an element by
 * this id and never imports a component.
 */
export const KINDS = {
  server: Server,
  service: Service,
  worker: Worker,
  database: Database,
  cache: Cache,
  'object-storage': ObjectStorage,
  'document-store': DocumentStore,
  'load-balancer': LoadBalancer,
  'api-gateway': ApiGateway,
  cdn: Cdn,
  dns: Dns,
  queue: Queue,
  topic: Topic,
  browser: Browser,
  'mobile-phone': MobilePhone,
  laptop: Laptop,
  person: Person,
  'people-group': PeopleGroup,
  'office-building': OfficeBuilding,
  cloud: Cloud,
  'external-service': ExternalService,
  decision: Decision,
  process: Process,
  terminator: Terminator,
  'auth-service': AuthService,
  lock: Lock,
  document: Document,
  message: Message,
  money: Money,
  clock: Clock,
  block: Block,
  packet: Packet,
  function: ServerlessFunction,
  container: Container,
  scheduler: Scheduler,
  'server-rack': ServerRack,
  'search-index': SearchIndex,
  'data-warehouse': DataWarehouse,
  'file-storage': FileStorage,
  'vector-store': VectorStore,
  router: Router,
  'reverse-proxy': ReverseProxy,
  'rate-limiter': RateLimiter,
  'vpn-tunnel': VpnTunnel,
  'event-stream': EventStream,
  webhook: Webhook,
  'workflow-engine': WorkflowEngine,
  'data-pipeline': DataPipeline,
  'notification-service': NotificationService,
  dashboard: Dashboard,
  'log-store': LogStore,
  alert: Alert,
  'config-store': ConfigStore,
  'service-registry': ServiceRegistry,
  coordinator: Coordinator,
  'ai-model': AiModel,
  'ai-agent': AiAgent,
  'analytics-engine': AnalyticsEngine,
  firewall: Firewall,
  key: Key,
  shield: Shield,
  'secrets-vault': SecretsVault,
  certificate: Certificate,
  'saas-app': SaasApp,
  'payment-provider': PaymentProvider,
  'identity-provider': IdentityProvider,
  reply: Reply,
  'event-pulse': EventPulse,
  token: Token,
  'error-packet': ErrorPacket,
  operator: Operator,
  bot: Bot,
  attacker: Attacker,
  'data-centre': DataCentre,
  store: Store,
  bank: Bank,
  warehouse: Warehouse,
  home: Home,
  globe: Globe,
  'location-pin': LocationPin,
  'iot-device': IotDevice,
  'payment-terminal': PaymentTerminal,
  'input-output': InputOutput,
  subprocess: Subprocess,
  'manual-step': ManualStep,
  split: Split,
  merge: Merge,
  wait: Wait,
  gear: Gear,
  'credit-card': CreditCard,
  chart: Chart,
  'shopping-cart': ShoppingCart,
  parcel: Parcel,
  chat: Chat,
  folder: Folder,
  media: Media,
  search: Search,
  warning: Warning,
} satisfies Record<string, ElementComponent>;

export type ElementKind = keyof typeof KINDS;

export const isKind = (kind: string): kind is ElementKind => Object.hasOwn(KINDS, kind);
