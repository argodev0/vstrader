import { NextRequest, NextResponse } from 'next/server';
import { GoogleGenAI } from '@google/genai';

export const runtime = 'nodejs';

const SYSTEM_INSTRUCTION = `You are a trading strategy parser. Convert natural language trading strategies into valid JSON schemas.

Output ONLY valid JSON with this exact structure:
{
  "name": "Strategy name",
  "description": "Brief description",
  "rules": [
    {
      "id": "rule_1",
      "name": "Rule name",
      "action": "buy" | "sell" | "close_long" | "close_short",
      "conditions": [
        {
          "indicator": "RSI" | "MACD" | "EMA" | "SMA" | "BOLLINGER" | "ATR" | "VOLUME",
          "period": 14,
          "period2": null,
          "comparison": "<" | ">" | "<=" | ">=" | "==" | "crosses_above" | "crosses_below",
          "value": 30
        }
      ],
      "conditionLogic": "AND" | "OR",
      "orderType": "market" | "limit",
      "sizeType": "percent_balance",
      "size": 10,
      "limitOffsetPercent": 0,
      "stopLoss": 2,
      "takeProfit": 5
    }
  ]
}

Rules:
1. RSI typically uses period 14, oscillates 0-100
2. MACD uses period (fast=12) and period2 (slow=26)
3. EMA/SMA periods are user-defined (common: 9, 20, 50, 200)
4. BOLLINGER uses period 20 by default, value can be "upper", "lower", "middle"
5. For "crosses_above"/"crosses_below", the value is the level being crossed
6. Always include reasonable stopLoss (1-5%) and takeProfit (2-10%) unless specified
7. Default to "percent_balance" for sizeType with 10% size

Parse the user's natural language input and output ONLY the JSON, no explanations.`;

export async function POST(request: NextRequest) {
  try {
    const { prompt } = await request.json();
    
    if (!prompt || typeof prompt !== 'string') {
      return NextResponse.json(
        { error: 'Invalid prompt' },
        { status: 400 }
      );
    }

    const apiKey = process.env.GEMINI_API_KEY;
    
    if (!apiKey) {
      // Return a mock response for development without API key
      return NextResponse.json({
        strategy: {
          name: "RSI Strategy",
          description: "Buy when RSI is oversold, sell when overbought",
          rules: [
            {
              id: "rule_1",
              name: "Buy on RSI oversold",
              action: "buy",
              conditions: [
                {
                  indicator: "RSI",
                  period: 14,
                  comparison: "<",
                  value: 30
                }
              ],
              conditionLogic: "AND",
              orderType: "market",
              sizeType: "percent_balance",
              size: 10,
              limitOffsetPercent: 0,
              stopLoss: 2,
              takeProfit: 5
            },
            {
              id: "rule_2", 
              name: "Sell on RSI overbought",
              action: "close_long",
              conditions: [
                {
                  indicator: "RSI",
                  period: 14,
                  comparison: ">",
                  value: 70
                }
              ],
              conditionLogic: "AND",
              orderType: "market",
              sizeType: "percent_balance",
              size: 100,
              limitOffsetPercent: 0,
              stopLoss: 2,
              takeProfit: 5
            }
          ]
        },
        mock: true
      });
    }

    const genAI = new GoogleGenAI({ apiKey });
    
    const response = await genAI.models.generateContent({
      model: 'gemini-2.0-flash',
      contents: prompt,
      config: {
        systemInstruction: SYSTEM_INSTRUCTION,
        temperature: 0.1,
        maxOutputTokens: 2048,
      },
    });

    const text = response.text || '';
    
    // Extract JSON from response
    let jsonStr = text;
    const jsonMatch = text.match(/```json\n?([\s\S]*?)\n?```/) || text.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      jsonStr = jsonMatch[1] || jsonMatch[0];
    }
    
    try {
      const strategy = JSON.parse(jsonStr);
      return NextResponse.json({ strategy, raw: text });
    } catch (parseError) {
      console.error('Failed to parse Gemini response:', parseError);
      return NextResponse.json(
        { error: 'Failed to parse strategy', raw: text },
        { status: 422 }
      );
    }
  } catch (error) {
    console.error('Gemini API error:', error);
    return NextResponse.json(
      { error: 'Failed to generate strategy' },
      { status: 500 }
    );
  }
}
