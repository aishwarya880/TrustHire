FROM mcr.microsoft.com/dotnet/sdk:11.0 AS build
WORKDIR /src

COPY TrustHire.API.csproj ./
RUN dotnet restore TrustHire.API.csproj

COPY . ./
RUN dotnet publish TrustHire.API.csproj -c Release -o /app/publish --no-restore

FROM mcr.microsoft.com/dotnet/aspnet:11.0 AS runtime
WORKDIR /app

COPY --from=build /app/publish ./

ENV ASPNETCORE_ENVIRONMENT=Production
ENV ASPNETCORE_FORWARDEDHEADERS_ENABLED=true
EXPOSE 8080

USER $APP_UID
ENTRYPOINT ["sh", "-c", "ASPNETCORE_URLS=http://0.0.0.0:${PORT:-8080} exec dotnet TrustHire.API.dll"]
