package dev.aidriven.welcome;

import jakarta.ws.rs.GET;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.Produces;
import jakarta.ws.rs.core.MediaType;

/**
 * First endpoint of the skeleton. Later, endpoints like this one select a skill
 * and delegate the work to the agent orchestrator.
 */
@Path("/api/welcome")
public class WelcomeResource {

    static final String WELCOME_MESSAGE =
            "Welcome to ai-driven-architecture! The Angular UI just talked to the Quarkus API.";

    @GET
    @Produces(MediaType.APPLICATION_JSON)
    public WelcomeResponse welcome() {
        return new WelcomeResponse(WELCOME_MESSAGE);
    }
}
