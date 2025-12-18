import { NextResponse } from "next/server";
import { processReservationMessage } from "@/lib/reservation-engine";
import { ReservationContext } from "@/lib/types";

export async function POST(request: Request) {
  try {
    const { message, context } = (await request.json()) as {
      message?: string;
      context?: ReservationContext;
    };

    if (!message || typeof message !== "string") {
      return NextResponse.json(
        { error: "Please provide a message for the assistant." },
        { status: 400 }
      );
    }

    const response = processReservationMessage(message, context);
    return NextResponse.json(response);
  } catch (error) {
    console.error("[assistant] error", error);
    return NextResponse.json(
      {
        error:
          "I'm sorry, something went wrong while handling that request. Please try again."
      },
      { status: 500 }
    );
  }
}
