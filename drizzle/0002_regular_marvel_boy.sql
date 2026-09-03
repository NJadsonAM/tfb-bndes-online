ALTER TABLE `tfb_rates` ADD `selic_rate` double NOT NULL;--> statement-breakpoint
ALTER TABLE `tfb_rates` ADD `selic_quote_date` varchar(16) NOT NULL;--> statement-breakpoint
ALTER TABLE `tfb_rates` ADD `selic_source_url` varchar(512) NOT NULL;