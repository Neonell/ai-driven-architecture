package dev.aidriven.welcome;

import static io.restassured.RestAssured.given;
import static org.hamcrest.Matchers.is;

import io.quarkus.test.junit.QuarkusTest;
import org.junit.jupiter.api.Test;

@QuarkusTest
class WelcomeResourceTest {

    @Test
    void returnsWelcomeMessage() {
        given()
                .when().get("/api/welcome")
                .then()
                .statusCode(200)
                .body("message", is(WelcomeResource.WELCOME_MESSAGE));
    }
}
