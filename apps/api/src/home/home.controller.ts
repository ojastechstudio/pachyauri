import { Controller, Get } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { HomeService } from './home.service';

@ApiTags('Home')
@Controller()
export class HomeController {
  constructor(private readonly homeService: HomeService) {}

  @Get('home')
  getHome() {
    return this.homeService.getHomePayload();
  }

  @Get('site-config')
  getSiteConfig() {
    return this.homeService.getSiteConfig();
  }
}
