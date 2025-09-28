export enum Sender {
  User = 'USER',
  Assistant = 'ASSISTANT',
  System = 'SYSTEM',
}

export enum MessageType {
  Text = 'TEXT',
  SearchResult = 'SEARCH_RESULT',
  Error = 'ERROR',
}

export interface Message {
  id: string;
  sender: Sender;
  type: MessageType;
  content: any;
  timestamp: string;
}

export interface GroundingChunk {
  web: {
    uri: string;
    title: string;
  }
}

export enum ConnectionState {
  Idle = 'Idle',
  Connecting = 'Connecting',
  Connected = 'Online',
  Disconnecting = 'Disconnecting',
  Error = 'Error',
}