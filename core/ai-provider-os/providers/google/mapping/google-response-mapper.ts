import { IAIResponse, IToolCall } from '../../../types';

export class GoogleResponseMapper {
  public static mapResponse(
    responseBody: any,
    model: string,
    latencyMs: number
  ): IAIResponse {
    try {
      const candidate = responseBody?.candidates?.[0];
      const parts = candidate?.content?.parts || [];
      let text = '';
      const toolCalls: IToolCall[] = [];

      for (const part of parts) {
        if (part.text) {
          text += part.text;
        }
        if (part.functionCall) {
          toolCalls.push({
            id: `call_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
            name: part.functionCall.name,
            arguments: part.functionCall.args || {}
          });
        }
      }
      
      const usageMetadata = responseBody?.usageMetadata;
      const tokensEstimated = usageMetadata ? (usageMetadata.promptTokenCount + usageMetadata.candidatesTokenCount) : undefined;

      return {
        response: text,
        model,
        provider: 'google',
        latencyMs,
        tokensEstimated,
        ...(toolCalls.length > 0 ? { toolCalls } : {})
      };
    } catch (err: any) {
      throw new Error(`Error al mapear la respuesta de Google AI Studio: ${err.message}`);
    }
  }
}
