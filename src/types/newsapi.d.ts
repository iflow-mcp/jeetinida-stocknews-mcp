declare module 'newsapi' {
  class NewsAPI {
    constructor(apiKey: string);
    v2: {
      everything(params: {
        q: string;
        from?: string;
        to?: string;
        language?: string;
        sortBy?: string;
      }): Promise<{
        articles?: Array<{
          title: string;
          url: string;
          description?: string;
          publishedAt?: string;
        }>;
      }>;
    };
  }
  export = NewsAPI;
}