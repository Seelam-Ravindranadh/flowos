FROM eclipse-temurin:17-jre-alpine
WORKDIR /app

RUN addgroup -S flowos && adduser -S flowos -G flowos

COPY target/*.jar app.jar
RUN chown flowos:flowos app.jar
USER flowos

EXPOSE 8080

ENV SPRING_PROFILES_ACTIVE=prod
ENV JAVA_OPTS="-XX:+UseContainerSupport -XX:MaxRAMPercentage=75.0 -Djava.security.egd=file:/dev/./urandom"

ENTRYPOINT ["sh", "-c", "java $JAVA_OPTS -jar app.jar"]